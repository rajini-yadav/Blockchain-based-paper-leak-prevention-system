
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

contract ExamPaper {

    address public immutable admin;

    mapping(address => bool) public examiners;

    uint256 public constant REQUIRED_APPROVALS = 2;

    bool public committeeConfigured;

    mapping(address => bool) public committeeMembers;

    // Question paper information
    struct Paper {
        uint256 paperId;
        address examiner;
        bytes32 paperHash;
        string ipfsCID;
        uint256 submittedAt;
        uint256 version;
    }

    uint256 public paperCount;

    mapping(uint256 => Paper) private papers;

    mapping(uint256 => uint256) public approvalCount;

    mapping(uint256 => uint256) public rejectionCount;

    // Paper ID => Version => Committee member
    mapping(uint256 => mapping(uint256 =>
        mapping(address => bool))) private versionVotes;

    // Events
    event ExaminerAdded(address indexed examiner);

    event PaperSubmitted(
        uint256 indexed paperId,
        address indexed examiner,
        bytes32 paperHash
    );

    event CommitteeConfigured(address[3] members);

    event ApprovalCast(
        uint256 indexed paperId,
        address indexed member,
        uint256 totalApprovals
    );

    event PaperApproved(uint256 indexed paperId);

    event RejectionCast(
        uint256 indexed paperId,
        address indexed member,
        uint256 totalRejections
    );

    event PaperRejected(uint256 indexed paperId);

    event PaperModified(
        uint256 indexed paperId,
        uint256 version,
        bytes32 newHash,
        string newCID
    );

    constructor() {
        admin = msg.sender;
    }

    // Access control
    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin allowed");
        _;
    }

    modifier onlyExaminer() {
        require(
            examiners[msg.sender],
            "Only examiner allowed"
        );
        _;
    }

    modifier onlyCommittee() {
        require(
            committeeMembers[msg.sender],
            "Only committee member allowed"
        );
        _;
    }

    // FEATURE 1: EXAMINER AND PAPER SUBMISSION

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
            submittedAt: block.timestamp,
            version: 1
        });

        emit PaperSubmitted(
            paperCount,
            msg.sender,
            _paperHash
        );
    }

    function getPaper(uint256 _paperId)
        external view returns (Paper memory)
    {
        requirePaperExists(_paperId);

        return papers[_paperId];
    }

    // FEATURE 2: COMMITTEE APPROVAL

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

    function requirePaperExists(uint256 _paperId)
        internal view
    {
        require(
            _paperId > 0 && _paperId <= paperCount,
            "Paper does not exist"
        );
    }

    function hasVoted(
        uint256 _paperId,
        address _member
    ) public view returns (bool) {

        return versionVotes[_paperId]
            [papers[_paperId].version][_member];
    }

    // Common validation for approval and rejection
    function validateVote(
        uint256 _paperId,
        uint256 _expectedVersion
    ) internal view {

        requirePaperExists(_paperId);

        require(
            papers[_paperId].version == _expectedVersion,
            "Incorrect paper version"
        );

        require(
            msg.sender != papers[_paperId].examiner,
            "Cannot approve own paper"
        );

        require(
            !hasVoted(_paperId, msg.sender),
            "Already voted"
        );

        require(
            approvalCount[_paperId] < REQUIRED_APPROVALS,
            "Paper already approved"
        );

        require(
            rejectionCount[_paperId] < REQUIRED_APPROVALS,
            "Paper already rejected"
        );
    }

    function approvePaper(
        uint256 _paperId,
        uint256 _expectedVersion
    ) external onlyCommittee {

        validateVote(_paperId, _expectedVersion);

        versionVotes[_paperId]
            [_expectedVersion][msg.sender] = true;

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

    function isApproved(uint256 _paperId)
        external view returns (bool)
    {
        requirePaperExists(_paperId);

        return approvalCount[_paperId]
            >= REQUIRED_APPROVALS;
    }

    // FEATURE 3: REJECTION AND MODIFICATION

    function rejectPaper(
        uint256 _paperId,
        uint256 _expectedVersion
    ) external onlyCommittee {

        validateVote(_paperId, _expectedVersion);

        versionVotes[_paperId]
            [_expectedVersion][msg.sender] = true;

        rejectionCount[_paperId]++;

        emit RejectionCast(
            _paperId,
            msg.sender,
            rejectionCount[_paperId]
        );

        if (
            rejectionCount[_paperId] == REQUIRED_APPROVALS
        ) {
            emit PaperRejected(_paperId);
        }
    }

    function isRejected(uint256 _paperId)
        external view returns (bool)
    {
        requirePaperExists(_paperId);

        return rejectionCount[_paperId]
            >= REQUIRED_APPROVALS;
    }

    function modifyPaper(
        uint256 _paperId,
        uint256 _expectedVersion,
        bytes32 _newHash,
        string calldata _newCID
    ) external onlyExaminer {

        requirePaperExists(_paperId);

        Paper storage paper = papers[_paperId];
        
        require(
        !released[_paperId],
        "Paper already released"
        );

        require(
            paper.examiner == msg.sender,
            "Only original examiner allowed"
        );

        require(
            paper.version == _expectedVersion,
            "Incorrect paper version"
        );

        require(
            _newHash != bytes32(0),
            "Invalid hash"
        );

        require(
            bytes(_newCID).length > 0,
            "Invalid CID"
        );

        // Update paper metadata
        paper.paperHash = _newHash;
        paper.ipfsCID = _newCID;
        paper.submittedAt = block.timestamp;

        // Create a new version
        paper.version++;

        // Invalidate previous approvals and rejections
        approvalCount[_paperId] = 0;
        rejectionCount[_paperId] = 0;
        releaseTime[_paperId] = 0;

        emit PaperModified(
            _paperId,
            paper.version,
            _newHash,
            _newCID
        );
    }

// FEATURE 4: TIME-LOCKED RELEASE

mapping(address => bool) public releaseOfficers;

mapping(uint256 => uint256) public releaseTime;

mapping(uint256 => bool) public released;

// Events
event ReleaseOfficerAdded(address indexed officer);

event PaperScheduled(
    uint256 indexed paperId,
    uint256 version,
    uint256 scheduledTime
);

event PaperReleased(
    uint256 indexed paperId,
    uint256 version,
    address indexed officer,
    uint256 releasedAt
);

// Authorize an exam officer
function addReleaseOfficer(address _officer)
    external onlyAdmin
{
    require(
        _officer != address(0),
        "Invalid officer address"
    );

    require(
        !releaseOfficers[_officer],
        "Officer already authorized"
    );

    releaseOfficers[_officer] = true;

    emit ReleaseOfficerAdded(_officer);
}

// Restrict release permission
modifier onlyReleaseOfficer() {
    require(
        releaseOfficers[msg.sender],
        "Only release officer allowed"
    );
    _;
}

// Schedule an approved paper
function scheduleRelease(
    uint256 _paperId,
    uint256 _expectedVersion,
    uint256 _releaseTime
) external onlyAdmin {

    requirePaperExists(_paperId);

    require(
        papers[_paperId].version == _expectedVersion,
        "Incorrect paper version"
    );

    require(
        !released[_paperId],
        "Paper already released"
    );

    require(
        approvalCount[_paperId] >= REQUIRED_APPROVALS,
        "Paper not approved"
    );

    require(
        releaseTime[_paperId] == 0,
        "Paper already scheduled"
    );

    require(
        _releaseTime > block.timestamp,
        "Release time must be in future"
    );

    releaseTime[_paperId] = _releaseTime;

    emit PaperScheduled(
        _paperId,
        _expectedVersion,
        _releaseTime
    );
}

// Release a question paper
function releasePaper(
    uint256 _paperId,
    uint256 _expectedVersion
) external onlyReleaseOfficer {

    requirePaperExists(_paperId);

    require(
        papers[_paperId].version == _expectedVersion,
        "Incorrect paper version"
    );

    require(
        !released[_paperId],
        "Paper already released"
    );

    require(
        approvalCount[_paperId] >= REQUIRED_APPROVALS,
        "Paper not approved"
    );

    require(
        releaseTime[_paperId] != 0,
        "Paper not scheduled"
    );

    require(
        block.timestamp >= releaseTime[_paperId],
        "Release time not reached"
    );

    released[_paperId] = true;

    emit PaperReleased(
        _paperId,
        _expectedVersion,
        msg.sender,
        block.timestamp
    );
}

// Check whether a paper is ready for release
function isReleaseReady(uint256 _paperId)
    external view returns (bool)
{
    requirePaperExists(_paperId);

    return (
        !released[_paperId] &&
        approvalCount[_paperId] >= REQUIRED_APPROVALS &&
        releaseTime[_paperId] != 0 &&
        block.timestamp >= releaseTime[_paperId]
    );
}

// FEATURE 5: SHA-256 INTEGRITY VERIFICATION

function verifyHash(
    uint256 _paperId,
    uint256 _expectedVersion,
    bytes32 _calculatedHash
) external view returns (bool) {

    requirePaperExists(_paperId);

    require(
        papers[_paperId].version == _expectedVersion,
        "Incorrect paper version"
    );

    return papers[_paperId].paperHash
        == _calculatedHash;
}

// FEATURE 6: AUDIT TRAIL AND ACCESS LOGGING

event PaperAccessRequested(
    uint256 indexed paperId,
    uint256 indexed version,
    address indexed officer
);

// Request access to a released question paper
function requestPaperAccess(
    uint256 _paperId,
    uint256 _expectedVersion
) external onlyReleaseOfficer {

    requirePaperExists(_paperId);

    require(
        papers[_paperId].version == _expectedVersion,
        "Incorrect paper version"
    );

    require(
        released[_paperId],
        "Paper not released"
    );

    emit PaperAccessRequested(
        _paperId,
        _expectedVersion,
        msg.sender
    );
}


}
