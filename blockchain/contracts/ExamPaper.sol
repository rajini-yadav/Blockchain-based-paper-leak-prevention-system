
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


// FEATURE 2: COMMITTEE APPROVAL

uint256 public constant REQUIRED_APPROVALS = 2;

bool public committeeConfigured;

// Authorized committee members
mapping(address => bool) public committeeMembers;

// Number of approvals for each paper
mapping(uint256 => uint256) public approvalCount;

// Track individual votes
mapping(uint256 => mapping(address => bool))
    public hasVoted;

// Committee events
event CommitteeConfigured(address[3] members);

event ApprovalCast(
    uint256 indexed paperId,
    address indexed member,
    uint256 totalApprovals
);

event PaperApproved(uint256 indexed paperId);

// Restrict access to committee members
modifier onlyCommittee() {
    require(
        committeeMembers[msg.sender],
        "Only committee member allowed"
    );
    _;
}

// Configure three committee members
function configureCommittee(
    address[3] calldata _members
) external onlyAdmin {

    require(
        !committeeConfigured,
        "Committee already configured"
    );

    for (uint256 i = 0; i < 3; i++) {

        require(
            _members[i] != address(0),
            "Invalid committee address"
        );

        require(
            !committeeMembers[_members[i]],
            "Duplicate committee member"
        );

        committeeMembers[_members[i]] = true;
    }

    committeeConfigured = true;

    emit CommitteeConfigured(_members);
}

// Approve a question paper
function approvePaper(uint256 _paperId)
    external onlyCommittee
{
    require(
        _paperId > 0 && _paperId <= paperCount,
        "Paper does not exist"
    );

    require(
        msg.sender != papers[_paperId].examiner,
        "Cannot approve own paper"
    );

    require(
        !hasVoted[_paperId][msg.sender],
        "Already voted"
    );

    require(
        approvalCount[_paperId] < REQUIRED_APPROVALS,
        "Paper already approved"
    );

    hasVoted[_paperId][msg.sender] = true;

    approvalCount[_paperId]++;

    emit ApprovalCast(
        _paperId,
        msg.sender,
        approvalCount[_paperId]
    );

    if (
        approvalCount[_paperId] == REQUIRED_APPROVALS
    ) {
        emit PaperApproved(_paperId);
    }
}

// Check approval status
function isApproved(uint256 _paperId)
    external view returns (bool)
{
    require(
        _paperId > 0 && _paperId <= paperCount,
        "Paper does not exist"
    );

    return approvalCount[_paperId]
        >= REQUIRED_APPROVALS;
}
}