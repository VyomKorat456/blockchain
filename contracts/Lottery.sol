
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/// @title Multi-Lottery contract with admin-created lotteries
contract Lottery {
    address public admin;

    struct Game {
        uint256 id;
        string name;
        bool active;
        address winner;
        uint256 totalPrize;
        uint256 completedAt;
        uint256 entryFee;
    }

    struct Participation {
        address participant;
        uint256 amount;
        uint256 timestamp;
    }

    uint256 public nextId = 1;
    mapping(uint256 => Game) public games;
    mapping(uint256 => address[]) private players;
    mapping(uint256 => uint256) private balances;
    mapping(uint256 => Participation[]) public participations;

    event LotteryCreated(uint256 indexed id, string name);
    event Entered(uint256 indexed id, address indexed player, uint256 amount);
    event WinnerPicked(uint256 indexed id, address indexed winner, uint256 amount);
    event LotteryClosed(uint256 indexed id);
    event ParticipationRecorded(uint256 indexed id, address indexed participant, uint256 amount);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }

    constructor() {
        admin = 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266;
    }

    function createLottery(string memory name, uint256 entryFee) public payable onlyAdmin returns (uint256) {
        require(msg.value > 0, "Admin must add initial prize");
        require(entryFee > 0, "Entry fee must be greater than 0");

        uint256 lotteryId = nextId++;
        games[lotteryId] = Game({
            id: lotteryId,
            name: name,
            active: true,
            winner: address(0),
            totalPrize: msg.value,
            completedAt: 0,
            entryFee: entryFee
        });
        emit LotteryCreated(lotteryId, name);
        return lotteryId;
    }

    function closeLottery(uint256 id) public onlyAdmin {
        require(games[id].id != 0, "Lottery not found");
        games[id].active = false;
        emit LotteryClosed(id);
    }

    function enter(uint256 id) public payable {
        require(games[id].id != 0 && games[id].active, "Lottery not active");
        require(msg.value == games[id].entryFee, "Must send exact entry fee");

        players[id].push(msg.sender);
        balances[id] += msg.value;

        // Record participation
        participations[id].push(Participation({
            participant: msg.sender,
            amount: msg.value,
            timestamp: block.timestamp
        }));

        emit Entered(id, msg.sender, msg.value);
        emit ParticipationRecorded(id, msg.sender, msg.value);
    }

    function getEntryFee(uint256 id) public view returns (uint256) {
        require(games[id].id != 0, "Lottery not found");
        return games[id].entryFee;
    }

    function getPlayers(uint256 id) public view returns (address[] memory) {
        return players[id];
    }

    function getBalance(uint256 id) public view returns (uint256) {
        return balances[id];
    }

    function pickWinner(uint256 id) public onlyAdmin {
        require(games[id].id != 0, "Lottery not found");
        require(participations[id].length > 0, "No participants");

        // Use only simple types for random generation - no struct arrays
        uint256 participantCount = participations[id].length;
        uint256 randomSeed = uint256(keccak256(abi.encodePacked(
            block.timestamp,
            block.prevrandao,
            participantCount,
            msg.sender,
            id,
            tx.gasprice
        )));
        uint256 index = randomSeed % participantCount;

        address payable winner = payable(participations[id][index].participant);
        uint256 totalPrize = balances[id];

        // Winner gets 90% of total prize, admin gets 10% as commission
        uint256 winnerPrize = (totalPrize * 90) / 100;
        uint256 adminCommission = totalPrize - winnerPrize;

        // Store winner information before reset
        games[id].winner = winner;
        games[id].totalPrize = winnerPrize;
        games[id].completedAt = block.timestamp;

        // reset before transfer
        delete players[id];
        delete participations[id];
        balances[id] = 0;

        // Transfer winner prize (90%)
        (bool sentToWinner, ) = winner.call{value: winnerPrize}('');
        require(sentToWinner, "Winner transfer failed");

        // Transfer admin commission (10%)
        (bool sentToAdmin, ) = admin.call{value: adminCommission}('');
        require(sentToAdmin, "Admin commission transfer failed");

        emit WinnerPicked(id, winner, winnerPrize);
    }

    function getLotteryInfo(uint256 id) public view returns (address winner, uint256 totalPrize, uint256 completedAt, bool isActive) {
        Game memory game = games[id];
        return (game.winner, game.totalPrize, game.completedAt, game.active);
    }

    function getParticipations(uint256 id) public view returns (Participation[] memory) {
        return participations[id];
    }

    function getParticipationCount(uint256 id) public view returns (uint256) {
        return participations[id].length;
    }

    function getLotteries() public view returns (uint256[] memory ids, string[] memory names, bool[] memory active) {
        uint256 count = nextId - 1;
        ids = new uint256[](count);
        names = new string[](count);
        active = new bool[](count);
        for (uint256 i = 0; i < count; i++) {
            uint256 currentId = i + 1;
            ids[i] = currentId;
            names[i] = games[currentId].name;
            active[i] = games[currentId].active;
        }
        return (ids, names, active);
    }
}
