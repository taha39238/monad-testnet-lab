import {
  createPublicClient,
  encodeFunctionData,
  formatEther,
  http,
  type Address,
  type Hex,
} from "viem";
import { generatePrivateKey, privateKeyToAccount, type PrivateKeyAccount } from "viem/accounts";
import { monadTestnet } from "viem/chains";

export const MONAD_RPC_URL = "https://testnet-rpc.monad.xyz";
export const MONAD_EXPLORER_URL = "https://testnet.monadscan.com";
export const HELLO_MONAD_CONTRACT: Address = "0xf547F45776EE8Cd5F12e83014B46057537864611";

export const HELLO_MONAD_ABI = [
  {
    type: "function",
    name: "ping",
    stateMutability: "nonpayable",
    inputs: [
      { name: "laneId", type: "uint8" },
      { name: "note", type: "string" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "getAllLanes",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "snapshot", type: "uint256[16]" }],
  },
  {
    type: "function",
    name: "userPings",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [{ name: "count", type: "uint256" }],
  },
] as const;

export const publicClient = createPublicClient({
  chain: monadTestnet,
  transport: http(MONAD_RPC_URL),
});

const STORAGE_KEY = "monad_blitz_lab_burner_pk_v1";

export function getOrCreateBurnerAccount(): PrivateKeyAccount {
  let pk = localStorage.getItem(STORAGE_KEY) as Hex | null;
  if (!pk || !/^0x[0-9a-fA-F]{64}$/.test(pk)) {
    pk = generatePrivateKey();
    localStorage.setItem(STORAGE_KEY, pk);
  }
  return privateKeyToAccount(pk);
}

export interface SyncTxReceipt {
  transactionHash: Hex;
  blockNumber: Hex;
  status: Hex;
  elapsedMs: number;
  laneId: number;
}

export class MonadZeroPopupSender {
  private account: PrivateKeyAccount;
  private nextNonce: number | null = null;
  private cachedFees: { maxFeePerGas: bigint; maxPriorityFeePerGas: bigint } | null = null;
  private feeFetchedAt = 0;

  constructor(account: PrivateKeyAccount) {
    this.account = account;
  }

  get address(): Address {
    return this.account.address;
  }

  async syncState(): Promise<{ balanceMon: string; nonce: number }> {
    const [bal, nonce] = await Promise.all([
      publicClient.getBalance({ address: this.account.address }),
      publicClient.getTransactionCount({ address: this.account.address }),
    ]);
    this.nextNonce = nonce;
    return { balanceMon: Number(formatEther(bal)).toFixed(4), nonce };
  }

  private async getFees() {
    if (this.cachedFees && Date.now() - this.feeFetchedAt < 15_000) {
      return this.cachedFees;
    }
    const fees = await publicClient.estimateFeesPerGas();
    this.cachedFees = {
      maxFeePerGas: fees.maxFeePerGas,
      maxPriorityFeePerGas: fees.maxPriorityFeePerGas,
    };
    this.feeFetchedAt = Date.now();
    return this.cachedFees;
  }

  async sendParallelPing(laneId: number, note: string): Promise<SyncTxReceipt> {
    if (this.nextNonce === null) {
      await this.syncState();
    }
    const nonce = this.nextNonce!;
    this.nextNonce = nonce + 1;

    const fees = await this.getFees();
    const data = encodeFunctionData({
      abi: HELLO_MONAD_ABI,
      functionName: "ping",
      args: [laneId, note],
    });

    const start = performance.now();
    const signedTx = await this.account.signTransaction({
      chainId: monadTestnet.id,
      to: HELLO_MONAD_CONTRACT,
      data,
      nonce,
      gas: 110_000n,
      maxFeePerGas: fees.maxFeePerGas,
      maxPriorityFeePerGas: fees.maxPriorityFeePerGas,
    });

    const response = await fetch(MONAD_RPC_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: nonce + 1,
        method: "eth_sendRawTransactionSync",
        params: [signedTx, 10_000],
      }),
    });

    const payload = (await response.json()) as {
      result?: { transactionHash: Hex; blockNumber: Hex; status: Hex };
      error?: { message: string };
    };

    if (payload.error || !payload.result) {
      await this.syncState();
      throw new Error(payload.error?.message || "Monad sync RPC error");
    }

    return {
      ...payload.result,
      elapsedMs: Math.round(performance.now() - start),
      laneId,
    };
  }
}
