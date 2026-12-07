// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {HelloMonadParallel} from "../src/HelloMonadParallel.sol";

contract HelloMonadParallelTest is Test {
    HelloMonadParallel internal lab;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    function setUp() public {
        lab = new HelloMonadParallel();
    }

    function test_ParallelLanesIsolateWrites() public {
        vm.prank(alice);
        lab.ping(0, "Kayseri Lane 0");

        vm.prank(bob);
        lab.ping(7, "Kayseri Lane 7");

        assertEq(lab.lanePings(0), 1);
        assertEq(lab.lanePings(7), 1);
        assertEq(lab.userPings(alice), 1);
        assertEq(lab.userPings(bob), 1);
        assertEq(lab.totalPings(), 2);
        assertEq(lab.lastNote(alice), "Kayseri Lane 0");
    }

    function test_RevertsOnInvalidLane() public {
        vm.expectRevert(abi.encodeWithSelector(HelloMonadParallel.InvalidLane.selector, 16));
        lab.ping(16, "Out of range");
    }
}
