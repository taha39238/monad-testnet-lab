// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {HelloMonadParallel} from "../src/HelloMonadParallel.sol";

contract DeployScript is Script {
    function run() external returns (HelloMonadParallel deployed) {
        vm.startBroadcast();
        deployed = new HelloMonadParallel();
        console.log("HelloMonadParallel deployed at:", address(deployed));
        vm.stopBroadcast();
    }
}
