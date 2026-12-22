import json


PROPOSAL = "prop-001"
TITLE = "Fund OpenGov Data Index"
PROPOSAL_URL = "https://dao.example.org/proposals/prop-001"
EVIDENCE_URLS = [
    "https://evidence.example.org/prop-001/claim-1",
    "https://evidence.example.org/prop-001/claim-2",
    "https://evidence.example.org/prop-001/claim-3",
]

PROPOSAL_TEXT = (
    "DAO Proposal prop-001: Fund the OpenGov Data Index for Q1 2027. "
    "The team will ship an open-source repository and public dashboard, "
    "complete an independent security review, and publish a quarterly "
    "transparency report with the treasury address and spend breakdown."
)

EVIDENCE_TEXTS = [
    (
        "OpenGov Data Index repository: https://github.com/opengov/data-index. "
        "The public dashboard is live at https://data.opengov.example.org."
    ),
    (
        "Independent security review completed by Harbor Audit on 2027-02-14. "
        "Report: https://audit.example.org/opengov-data-index-2027."
    ),
    (
        "Q1 2027 transparency report lists treasury multisig "
        "0x1234567890abcdef1234567890abcdef12345678 and spend breakdown: "
        "120,000 USDC engineering, 60,000 USDC infrastructure."
    ),
]

CLAIMS = [
    (
        "The team will publish an open-source repository and a live public dashboard.",
        EVIDENCE_URLS[0],
    ),
    (
        "An independent security review will be completed and published.",
        EVIDENCE_URLS[1],
    ),
    (
        "A quarterly transparency report will list the treasury address and spend breakdown.",
        EVIDENCE_URLS[2],
    ),
]


def _finding(
    supported=7,
    contradicted=0,
    insufficient=0,
    consistency="consistent",
    reasoning="Claims checked against the linked evidence.",
):
    return {
        "supported_mask": supported,
        "contradicted_mask": contradicted,
        "insufficient_mask": insufficient,
        "consistency": consistency,
        "reasoning": reasoning,
    }


def _mock(
    vm,
    proposal_text=PROPOSAL_TEXT,
    evidence_texts=None,
    finding=None,
):
    vm.mock_web(
        r".*dao\.example\.org/proposals/prop-001.*",
        {"status": 200, "body": proposal_text},
    )
    if evidence_texts is None:
        evidence_texts = EVIDENCE_TEXTS
    for index, text in enumerate(evidence_texts):
        vm.mock_web(
            r".*evidence\.example\.org/prop-001/claim-" + str(index + 1) + r".*",
            {"status": 200, "body": text},
        )
    if finding is not None:
        vm.mock_llm(
            r".*DAO PROPOSAL FACT-CHECK REVIEW.*",
            json.dumps(finding),
        )


def _register(
    contract,
    vm,
    author,
    proposal_id=PROPOSAL,
    title=TITLE,
    proposal_url=PROPOSAL_URL,
):
    vm.sender = author
    contract.register_proposal(proposal_id, title, proposal_url)


def _add_claims(contract, vm, author, count=3, proposal_id=PROPOSAL):
    vm.sender = author
    for index in range(count):
        text, url = CLAIMS[index % len(CLAIMS)]
        contract.add_claim(proposal_id, text, url)


def _prepare(
    contract,
    vm,
    author,
    count=3,
    finding=None,
    proposal_text=PROPOSAL_TEXT,
    evidence_texts=None,
):
    _register(contract, vm, author)
    _add_claims(contract, vm, author, count=count)
    _mock(
        vm,
        proposal_text=proposal_text,
        evidence_texts=evidence_texts,
        finding=finding or _finding(supported=(1 << count) - 1),
    )


def _expect_error(callable_action):
    try:
        callable_action()
    except Exception:
        return True
    return False


def test_register_proposal_stores_author_and_draft_state(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _register(contract, direct_vm, direct_alice)

    result = contract.get_proposal(PROPOSAL)
    assert result["proposal_id"] == PROPOSAL
    assert result["title"] == TITLE
    assert result["proposal_url"] == PROPOSAL_URL
    author_hex = direct_alice.hex()
    assert result["author"].lower() == "0x" + author_hex.lower()
    assert result["claim_count"] == 0
    assert result["state"] == 0
    assert result["verdict"] == 0
    assert result["supported_mask"] == 0
    assert result["contradicted_mask"] == 0
    assert result["insufficient_mask"] == 0
    assert result["claims"] == []
    assert contract.is_proposal_verified(PROPOSAL) is False


def test_duplicate_proposal_id_is_rejected(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _register(contract, direct_vm, direct_alice)

    assert _expect_error(
        lambda: _register(contract, direct_vm, direct_alice)
    ) is True


def test_invalid_proposal_urls_are_rejected(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    direct_vm.sender = direct_alice
    invalid_urls = [
        "http://dao.example.org/proposals/prop-001",
        "https://",
        "https:///proposals/prop-001",
        "https://dao.example.org/proposals/with space",
        "https://dao.example.org/" + ("a" * 400),
    ]
    for index, url in enumerate(invalid_urls):
        assert _expect_error(
            lambda url=url, index=index: contract.register_proposal(
                "prop-url-" + str(index), TITLE, url
            )
        ) is True


def test_invalid_proposal_ids_and_titles_are_rejected(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    direct_vm.sender = direct_alice
    assert _expect_error(
        lambda: contract.register_proposal("x", TITLE, PROPOSAL_URL)
    ) is True
    assert _expect_error(
        lambda: contract.register_proposal("x" * 65, TITLE, PROPOSAL_URL)
    ) is True
    assert _expect_error(
        lambda: contract.register_proposal(PROPOSAL, "", PROPOSAL_URL)
    ) is True
    assert _expect_error(
        lambda: contract.register_proposal(PROPOSAL, "x" * 161, PROPOSAL_URL)
    ) is True


def test_add_claim_and_read_claim_listing(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _register(contract, direct_vm, direct_alice)
    _add_claims(contract, direct_vm, direct_alice, count=3)

    proposal = contract.get_proposal(PROPOSAL)
    assert proposal["claim_count"] == 3
    assert len(proposal["claims"]) == 3
    assert contract.list_claims(PROPOSAL) == [1, 2, 3]
    assert contract.get_claim(PROPOSAL, 2)["text"] == CLAIMS[1][0]
    assert contract.get_claim(PROPOSAL, 2)["evidence_url"] == CLAIMS[1][1]
    assert contract.get_claim(PROPOSAL, 2)["outcome"] == 0
    assert contract.get_claim(PROPOSAL, 2)["outcome_name"] == "unresolved"
    assert contract.get_claim(PROPOSAL, 4) == {}


def test_claim_text_and_evidence_url_validation(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _register(contract, direct_vm, direct_alice)
    direct_vm.sender = direct_alice

    assert _expect_error(
        lambda: contract.add_claim(PROPOSAL, "  ", EVIDENCE_URLS[0])
    ) is True
    assert _expect_error(
        lambda: contract.add_claim(PROPOSAL, "x" * 281, EVIDENCE_URLS[0])
    ) is True
    assert _expect_error(
        lambda: contract.add_claim(PROPOSAL, CLAIMS[0][0], "http://evidence.example.org/a")
    ) is True
    assert _expect_error(
        lambda: contract.add_claim(PROPOSAL, CLAIMS[0][0], "https://")
    ) is True
    assert _expect_error(
        lambda: contract.add_claim(PROPOSAL, CLAIMS[0][0], "https://evidence.example.org/" + "a" * 400)
    ) is True


def test_claim_limit_is_five(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _register(contract, direct_vm, direct_alice)
    _add_claims(contract, direct_vm, direct_alice, count=5)

    assert contract.get_proposal(PROPOSAL)["claim_count"] == 5
    assert _expect_error(
        lambda: contract.add_claim(
            PROPOSAL,
            "A sixth claim should not fit.",
            "https://evidence.example.org/prop-001/claim-6",
        )
    ) is True


def test_only_author_can_add_claims(
    direct_vm, direct_deploy, direct_alice, direct_bob
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _register(contract, direct_vm, direct_alice)
    direct_vm.sender = direct_bob
    assert _expect_error(
        lambda: contract.add_claim(PROPOSAL, CLAIMS[0][0], EVIDENCE_URLS[0])
    ) is True
    assert contract.get_proposal(PROPOSAL)["claim_count"] == 0


def test_claims_are_rejected_after_verification(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(contract, direct_vm, direct_alice, count=3)
    contract.verify_proposal(PROPOSAL)

    direct_vm.sender = direct_alice
    assert _expect_error(
        lambda: contract.add_claim(
            PROPOSAL,
            "A post-verification claim.",
            "https://evidence.example.org/prop-001/claim-4",
        )
    ) is True


def test_claims_are_rejected_after_withdrawal(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _register(contract, direct_vm, direct_alice)
    direct_vm.sender = direct_alice
    contract.withdraw_proposal(PROPOSAL)

    assert _expect_error(
        lambda: contract.add_claim(PROPOSAL, CLAIMS[0][0], EVIDENCE_URLS[0])
    ) is True


def test_verify_requires_existing_proposal_with_claims(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    assert _expect_error(
        lambda: contract.verify_proposal("missing-proposal")
    ) is True

    _register(contract, direct_vm, direct_alice)
    assert _expect_error(
        lambda: contract.verify_proposal(PROPOSAL)
    ) is True


def test_verification_is_permissionless_and_repeat_is_rejected(
    direct_vm, direct_deploy, direct_alice, direct_bob
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(contract, direct_vm, direct_alice, count=3)

    direct_vm.sender = direct_bob
    contract.verify_proposal(PROPOSAL)
    assert contract.get_proposal(PROPOSAL)["state"] == 1
    assert _expect_error(
        lambda: contract.verify_proposal(PROPOSAL)
    ) is True


def test_verified_outcome_requires_every_claim_supported(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(contract, direct_vm, direct_alice, count=3)

    contract.verify_proposal(PROPOSAL)

    result = contract.get_proposal(PROPOSAL)
    assert result["state"] == 1
    assert result["verdict"] == 1
    assert result["supported_mask"] == 7
    assert result["contradicted_mask"] == 0
    assert result["insufficient_mask"] == 0
    assert result["consistency"] == "consistent"
    assert result["supported"] == ["claim_1", "claim_2", "claim_3"]
    assert result["contradicted"] == []
    assert result["insufficient"] == []
    assert result["round"] == 1
    assert [claim["outcome"] for claim in result["claims"]] == [1, 1, 1]
    assert contract.is_proposal_verified(PROPOSAL) is True


def test_any_contradicted_claim_is_disputed(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(
        contract,
        direct_vm,
        direct_alice,
        count=3,
        finding=_finding(supported=5, contradicted=2, insufficient=0),
    )

    contract.verify_proposal(PROPOSAL)

    result = contract.get_proposal(PROPOSAL)
    assert result["verdict"] == 2
    assert result["supported_mask"] == 5
    assert result["contradicted_mask"] == 2
    assert result["insufficient_mask"] == 0
    assert [claim["outcome"] for claim in result["claims"]] == [1, 2, 1]
    assert contract.is_proposal_verified(PROPOSAL) is False


def test_insufficient_claim_without_contradiction_is_insufficient(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(
        contract,
        direct_vm,
        direct_alice,
        count=3,
        finding=_finding(supported=3, contradicted=0, insufficient=4),
    )

    contract.verify_proposal(PROPOSAL)

    result = contract.get_proposal(PROPOSAL)
    assert result["verdict"] == 3
    assert result["supported_mask"] == 3
    assert result["insufficient_mask"] == 4
    assert [claim["outcome"] for claim in result["claims"]] == [1, 1, 3]
    assert contract.is_proposal_verified(PROPOSAL) is False


def test_mixed_supported_contradicted_and_insufficient_is_disputed(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(
        contract,
        direct_vm,
        direct_alice,
        count=3,
        finding=_finding(supported=1, contradicted=2, insufficient=4),
    )

    contract.verify_proposal(PROPOSAL)

    result = contract.get_proposal(PROPOSAL)
    assert result["verdict"] == 2
    assert [claim["outcome"] for claim in result["claims"]] == [1, 2, 3]


def test_supported_and_insufficient_without_contradiction_is_insufficient(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(
        contract,
        direct_vm,
        direct_alice,
        count=2,
        finding=_finding(supported=1, contradicted=0, insufficient=2),
    )

    contract.verify_proposal(PROPOSAL)

    result = contract.get_proposal(PROPOSAL)
    assert result["verdict"] == 3
    assert result["supported_mask"] == 1
    assert result["insufficient_mask"] == 2
    assert contract.is_proposal_verified(PROPOSAL) is False


def test_unclassified_claim_fails_verified_gate(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(
        contract,
        direct_vm,
        direct_alice,
        count=2,
        finding=_finding(supported=1, contradicted=0, insufficient=0),
    )

    contract.verify_proposal(PROPOSAL)

    result = contract.get_proposal(PROPOSAL)
    assert result["verdict"] == 3
    assert result["supported_mask"] == 1
    assert contract.is_proposal_verified(PROPOSAL) is False


def test_conflicting_sources_need_review(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(
        contract,
        direct_vm,
        direct_alice,
        count=3,
        finding=_finding(
            supported=7,
            contradicted=0,
            insufficient=0,
            consistency="conflicting",
        ),
    )

    contract.verify_proposal(PROPOSAL)

    result = contract.get_proposal(PROPOSAL)
    assert result["verdict"] == 4
    assert result["consistency"] == "conflicting"
    assert contract.is_proposal_verified(PROPOSAL) is False


def test_unreadable_proposal_fails_closed_to_review(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(
        contract,
        direct_vm,
        direct_alice,
        count=3,
        proposal_text="",
    )

    contract.verify_proposal(PROPOSAL)

    result = contract.get_proposal(PROPOSAL)
    assert result["verdict"] == 4
    assert result["supported_mask"] == 0
    assert result["contradicted_mask"] == 0
    assert result["insufficient_mask"] == 0
    assert result["consistency"] == "insufficient"
    assert "could not be read" in result["reasoning"]
    assert [claim["outcome"] for claim in result["claims"]] == [3, 3, 3]
    assert contract.is_proposal_verified(PROPOSAL) is False


def test_unreadable_evidence_fails_closed_to_review(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(
        contract,
        direct_vm,
        direct_alice,
        count=3,
        evidence_texts=[EVIDENCE_TEXTS[0], "", EVIDENCE_TEXTS[2]],
    )

    contract.verify_proposal(PROPOSAL)

    result = contract.get_proposal(PROPOSAL)
    assert result["verdict"] == 4
    assert result["consistency"] == "insufficient"
    assert result["supported_mask"] == 0
    assert contract.is_proposal_verified(PROPOSAL) is False


def test_fail_closed_payload_is_exact(direct_deploy):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    expected = {
        "supported_mask": 0,
        "contradicted_mask": 0,
        "insufficient_mask": 0,
        "consistency": "insufficient",
        "reasoning": "proposal or claim evidence could not be read",
    }
    assert contract._fail_closed() == expected
    assert contract._is_fail_closed(expected) is True
    assert contract._is_fail_closed(
        {**expected, "supported_mask": 1}
    ) is False
    assert contract._is_fail_closed(
        {**expected, "consistency": "conflicting"}
    ) is False
    assert contract._is_fail_closed(
        {**expected, "reasoning": "short"}
    ) is False
    assert contract._is_fail_closed({**expected, "extra": 1}) is False
    assert contract._is_fail_closed("garbage") is False


def test_validator_accepts_matching_masks_and_consistency(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(contract, direct_vm, direct_alice, count=3)

    contract.verify_proposal(PROPOSAL)

    assert direct_vm.run_validator() is True


def test_validator_rejects_changed_supported_mask(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(contract, direct_vm, direct_alice, count=3)
    contract.verify_proposal(PROPOSAL)

    direct_vm.clear_mocks()
    _mock(direct_vm, finding=_finding(supported=3, insufficient=4))

    assert direct_vm.run_validator() is False


def test_validator_rejects_changed_contradicted_mask(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(contract, direct_vm, direct_alice, count=3)
    contract.verify_proposal(PROPOSAL)

    direct_vm.clear_mocks()
    _mock(direct_vm, finding=_finding(supported=6, contradicted=1))

    assert direct_vm.run_validator() is False


def test_validator_rejects_changed_insufficient_mask(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(contract, direct_vm, direct_alice, count=3)
    contract.verify_proposal(PROPOSAL)

    direct_vm.clear_mocks()
    _mock(direct_vm, finding=_finding(supported=7, insufficient=1))

    assert direct_vm.run_validator() is False


def test_validator_rejects_changed_consistency(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(contract, direct_vm, direct_alice, count=3)
    contract.verify_proposal(PROPOSAL)

    direct_vm.clear_mocks()
    _mock(
        direct_vm,
        finding=_finding(supported=7, consistency="conflicting"),
    )

    assert direct_vm.run_validator() is False


def test_validator_ignores_reasoning_wording(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(
        contract,
        direct_vm,
        direct_alice,
        count=3,
        finding=_finding(supported=7, reasoning="Leader wording."),
    )
    contract.verify_proposal(PROPOSAL)

    direct_vm.clear_mocks()
    _mock(
        direct_vm,
        finding=_finding(supported=7, reasoning="Different validator wording."),
    )

    assert direct_vm.run_validator() is True


def test_validator_accepts_exact_fail_closed_payload(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(
        contract,
        direct_vm,
        direct_alice,
        count=2,
        proposal_text="",
    )
    contract.verify_proposal(PROPOSAL)

    assert direct_vm.run_validator() is True


def test_only_author_can_withdraw(
    direct_vm, direct_deploy, direct_alice, direct_bob
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _register(contract, direct_vm, direct_alice)
    direct_vm.sender = direct_bob

    assert _expect_error(
        lambda: contract.withdraw_proposal(PROPOSAL)
    ) is True
    assert contract.get_proposal(PROPOSAL)["state"] == 0


def test_withdrawal_closes_verified_gate(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(contract, direct_vm, direct_alice, count=3)
    contract.verify_proposal(PROPOSAL)
    assert contract.is_proposal_verified(PROPOSAL) is True

    direct_vm.sender = direct_alice
    contract.withdraw_proposal(PROPOSAL)

    result = contract.get_proposal(PROPOSAL)
    assert result["state"] == 2
    assert contract.is_proposal_verified(PROPOSAL) is False
    assert _expect_error(
        lambda: contract.verify_proposal(PROPOSAL)
    ) is True


def test_withdraw_unknown_proposal_is_rejected(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    direct_vm.sender = direct_alice
    assert _expect_error(
        lambda: contract.withdraw_proposal("missing-proposal")
    ) is True


def test_unknown_proposal_views_are_safe(direct_deploy):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    assert contract.get_proposal("missing-proposal") == {}
    assert contract.get_claim("missing-proposal", 1) == {}
    assert contract.list_claims("missing-proposal") == []
    assert contract.is_proposal_verified("missing-proposal") is False


def test_list_proposals_preserves_registration_order(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _register(contract, direct_vm, direct_alice, proposal_id="prop-002")
    _register(contract, direct_vm, direct_alice, proposal_id="prop-001")
    _register(contract, direct_vm, direct_alice, proposal_id="prop-003")

    assert contract.list_proposals() == ["prop-002", "prop-001", "prop-003"]


def test_policy_meta_is_stable(direct_deploy):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    policy = contract.policy_meta()
    assert policy["policy_version"] == "proposal-factcheck-v1"
    assert policy["max_claims"] == 5
    assert policy["all_claims"] == 31
    assert policy["draft"] == 0
    assert policy["assessed"] == 1
    assert policy["withdrawn"] == 2
    assert policy["unassessed"] == 0
    assert policy["verified"] == 1
    assert policy["disputed"] == 2
    assert policy["insufficient"] == 3
    assert policy["review_required"] == 4
    assert policy["claim_unresolved"] == 0
    assert policy["claim_supported"] == 1
    assert policy["claim_contradicted"] == 2
    assert policy["claim_insufficient"] == 3
    assert policy["fail_closed_reason"] == (
        "proposal or claim evidence could not be read"
    )


def test_masks_are_normalized_to_disjoint_claim_bits(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/proposal_factcheck_console.py")
    _prepare(
        contract,
        direct_vm,
        direct_alice,
        count=2,
        finding=_finding(supported=3, contradicted=1, insufficient=1),
    )

    contract.verify_proposal(PROPOSAL)

    result = contract.get_proposal(PROPOSAL)
    assert result["contradicted_mask"] == 1
    assert result["supported_mask"] == 2
    assert result["insufficient_mask"] == 0
    assert result["verdict"] == 2
