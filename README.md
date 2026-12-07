# ⚡ Monad Parallel EVM & Sync-RPC Benchmark Lab

An experimental Solidity (`0.8.28`, `evm_version = "prague"`) + `viem` benchmark lab exploring **zero-contention parallel storage slots** and **sub-second zero-popup confirmations** via `eth_sendRawTransactionSync` on **Monad Testnet (`Chain ID: 10143`)**.

---

## 🔗 Live Verified Deployment (Monad Testnet)

- **Contract:** `HelloMonadParallel`
- **Address:** `0xf547F45776EE8Cd5F12e83014B46057537864611`
- **Monadscan (Verified):** [https://testnet.monadscan.com/address/0xf547F45776EE8Cd5F12e83014B46057537864611](https://testnet.monadscan.com/address/0xf547F45776EE8Cd5F12e83014B46057537864611)
- **MonadVision (Verified):** [https://testnet.monadvision.com/address/0xf547F45776EE8Cd5F12e83014B46057537864611](https://testnet.monadvision.com/address/0xf547F45776EE8Cd5F12e83014B46057537864611)

---

## 🧠 Architecture Highlights

1. **Slot-by-Slot Parallel Execution Isolation (`HelloMonadParallel.sol`):**
   - Avoids mutating a shared global `total++` storage slot during state-changing calls so concurrent transactions targeting independent lanes (`laneId: 0..15`) and distinct user addresses (`userPings[msg.sender]`) execute without storage-slot contention under Monad's Optimistic Concurrency Control (OCC).
   - Aggregates totals lazily in read-only `view` queries (`totalPings()`, `getAllLanes()`).
2. **Sub-Second Zero-Popup Client Engine (`web/src/monadParallelEngine.ts`):**
   - Generates a client-side `viem` burner account in `localStorage`, caches EIP-1559 fee estimates, tracks nonces optimistically (`nextNonce++`), signs raw transactions offline, and submits via Monad's synchronous `eth_sendRawTransactionSync` JSON-RPC endpoint (~450 ms round-trip receipt).

---

## 🧪 Running Contract Tests

```bash
cd contracts
forge test -vv
```
