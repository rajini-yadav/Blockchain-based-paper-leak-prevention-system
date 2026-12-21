
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

contract ExamPaper {

    // Administrator
    address public immutable admin;

    // Authorized examiners
    mapping(address => bool) public examiners;

    // Question paper structure
    struct Paper {
        uint256 paperId;
        address examiner;
        bytes32 paperHash;
        string ipfsCID;
        uint256 submittedAt;
    }

    // Total number of papers
    uint256 public paperCount;

    // Store paper metadata
    mapping(uint256 => Paper) private papers;

    // Events
    event ExaminerAdded(address indexed examiner);

    event PaperSubmitted(
        uint256 indexed paperId,
        address indexed examiner,
        bytes32 paperHash
    );

    // Initialize administrator
    constructor() {
        admin = msg.sender;
    }

    // Administrator permission
    modifier onlyAdmin() {
        require(
            msg.sender == admin,
            "Only admin allowed"
        );
        _;
    }

    // Examiner permission
    modifier onlyExaminer() {
        require(
            examiners[msg.sender],
            "Only examiner allowed"
        );
        _;
    }

    // Authorize examiner
    function addExaminer(address _examiner)
        public onlyAdmin
    {
        require(
            _examiner != address(0),
            "Invalid address"
        );

        require(
            !examiners[_examiner],
            "Already authorized"
        );

        examiners[_examiner] = true;

        emit ExaminerAdded(_examiner);
    }

    // Submit question paper metadata
    function submitPaper(
        bytes32 _paperHash,
        string calldata _ipfsCID
    ) external onlyExaminer {

        require(
            _paperHash != bytes32(0),
            "Invalid hash"
        );

        require(
            bytes(_ipfsCID).length > 0,
            "Invalid CID"
        );

        paperCount++;

        papers[paperCount] = Paper({
            paperId: paperCount,
            examiner: msg.sender,
            paperHash: _paperHash,
            ipfsCID: _ipfsCID,
            submittedAt: block.timestamp
        });

        emit PaperSubmitted(
            paperCount,
            msg.sender,
            _paperHash
        );
    }

    // Retrieve paper metadata
    function getPaper(uint256 _paperId)
        external view returns (Paper memory)
    {
        require(
            _paperId > 0 && _paperId <= paperCount,
            "Paper does not exist"
        );

        return papers[_paperId];
    }
}
