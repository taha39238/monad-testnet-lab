// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title HelloMonadParallel — Monad Parallel EVM Learning & Speed Benchmark Contract
/// @notice Shards writes across 16 independent storage lanes and per-user slots
///         to avoid single-slot contention under Monad's Optimistic Parallel EVM.
contract HelloMonadParallel {
    uint8 public constant LANE_COUNT = 16;

    error InvalidLane(uint8 laneId);

    mapping(uint8 laneId => uint256 count) public lanePings;
    mapping(address user => uint256 count) public userPings;
    mapping(address user => string note) public lastNote;

    event ParallelPing(address indexed user, uint8 indexed laneId, uint256 userTotal, string note);

    function ping(uint8 laneId, string calldata note) external {
        if (laneId >= LANE_COUNT) revert InvalidLane(laneId);

        unchecked {
            lanePings[laneId] += 1;
            userPings[msg.sender] += 1;
        }
        if (bytes(note).length > 0) {
            lastNote[msg.sender] = note;
        }

        emit ParallelPing(msg.sender, laneId, userPings[msg.sender], note);
    }

    function totalPings() external view returns (uint256 total) {
        for (uint8 i = 0; i < LANE_COUNT; i++) {
            total += lanePings[i];
        }
    }

    function getAllLanes() external view returns (uint256[16] memory snapshot) {
        for (uint8 i = 0; i < LANE_COUNT; i++) {
            snapshot[i] = lanePings[i];
        }
    }
}
