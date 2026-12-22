import { createClient } from 'genlayer-js'
import { studionet } from 'genlayer-js/chains'
import { ExecutionResult } from 'genlayer-js/types'
import type { CalldataEncodable } from 'genlayer-js/types'
import {
  CONTRACT_ADDRESS,
  CONTRACT_ADDRESS_CONFIGURED,
  EXPLORER_URL,
  GENLAYER_RPC_URL,
} from '../config'
import type {
  ClaimForm,
  ProposalForm,
  TransactionPhase,
  WriteAction,
} from '../types'
import { normalizeProposal } from './normalize'
import {
  executionErrorMessage,
  resolveExecutionResult,
  type ReceiptLike,
} from './receipt'

interface EthereumProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
  on?: (event: string, handler: (...args: unknown[]) => void) => void
  removeListener?: (event: string, handler: (...args: unknown[]) => void) => void
}

declare global {
  interface Window {
    ethereum?: EthereumProvider
  }
}

const readClient = createClient({
  chain: studionet,
  endpoint: GENLAYER_RPC_URL,
})

function contractAddress(): `0x${string}` {
  if (!CONTRACT_ADDRESS_CONFIGURED) {
    throw new Error(
      'Contract address is still a deployment placeholder. Set VITE_CONTRACT_ADDRESS after deployment.',
    )
  }
  return CONTRACT_ADDRESS as `0x${string}`
}

function getProvider(): EthereumProvider {
  if (!window.ethereum) {
    throw new Error(
      'No browser wallet found. Install an EIP-1193 wallet to write.',
    )
  }
  return window.ethereum
}

export function normalizeWalletError(cause: unknown): Error {
  if (cause instanceof Error) return cause
  const detail = cause as
    | { code?: number; message?: string; data?: { message?: string } }
    | undefined
  if (detail?.code === 4001) return new Error('You rejected the wallet request.')
  if (detail?.code === -32002) {
    return new Error(
      'A wallet request is already pending. Open your wallet to continue.',
    )
  }
  return new Error(
    detail?.data?.message ||
      detail?.message ||
      'The wallet request failed.',
  )
}

export async function connectWallet(): Promise<string> {
  try {
    const accounts = (await getProvider().request({
      method: 'eth_requestAccounts',
    })) as string[]
    if (!accounts[0]) throw new Error('The wallet did not return an account.')
    return accounts[0]
  } catch (cause) {
    throw normalizeWalletError(cause)
  }
}

export async function getConnectedAccounts(): Promise<string[]> {
  if (!window.ethereum) return []
  try {
    return (await window.ethereum.request({
      method: 'eth_accounts',
    })) as string[]
  } catch {
    return []
  }
}

const STUDIONET_CHAIN_ID = `0x${studionet.id.toString(16)}`

async function switchToStudioNet(provider: EthereumProvider): Promise<void> {
  const current = (await provider
    .request({ method: 'eth_chainId' })
    .catch(() => undefined)) as string | undefined
  if (current?.toLowerCase() === STUDIONET_CHAIN_ID) return
  try {
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: STUDIONET_CHAIN_ID }],
    })
    return
  } catch (cause) {
    const error = cause as { code?: number; message?: string }
    if (error?.code === 4001) throw normalizeWalletError(cause)
    const message = String(error?.message ?? '').toLowerCase()
    if (
      error?.code !== 4902 &&
      !message.includes('unrecognized') &&
      !message.includes('not added') &&
      !message.includes('unknown chain')
    ) {
      throw normalizeWalletError(cause)
    }
  }
  try {
    await provider.request({
      method: 'wallet_addEthereumChain',
      params: [
        {
          chainId: STUDIONET_CHAIN_ID,
          chainName: studionet.name,
          rpcUrls: [GENLAYER_RPC_URL],
          nativeCurrency: studionet.nativeCurrency,
          blockExplorerUrls: [EXPLORER_URL],
        },
      ],
    })
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: STUDIONET_CHAIN_ID }],
    })
  } catch (cause) {
    throw normalizeWalletError(cause)
  }
}

export async function ensureSigningReady(): Promise<void> {
  await switchToStudioNet(getProvider())
}

export async function readProposal(proposalId: string) {
  const result = await readClient.readContract({
    address: contractAddress(),
    functionName: 'get_proposal',
    args: [proposalId.trim().toLowerCase()],
  })
  return normalizeProposal(result)
}

export async function readVerified(proposalId: string) {
  return Boolean(
    await readClient.readContract({
      address: contractAddress(),
      functionName: 'is_proposal_verified',
      args: [proposalId.trim().toLowerCase()],
    }),
  )
}

async function submitTransaction(
  account: string,
  _action: WriteAction,
  functionName: string,
  args: CalldataEncodable[],
  onPhase: (phase: TransactionPhase, message: string, hash?: string) => void,
) {
  const address = contractAddress()
  onPhase('preparing', 'Preparing StudioNet transaction.', undefined)
  await ensureSigningReady()
  const client = createClient({
    chain: studionet,
    endpoint: GENLAYER_RPC_URL,
    account: account as `0x${string}`,
    provider: getProvider() as never,
  })
  const heavyVerification = functionName === 'verify_proposal'
  const feeEstimate = await client.estimateTransactionFees({
    leaderTimeunitsAllocation: heavyVerification ? 2000n : 500n,
    validatorTimeunitsAllocation: heavyVerification ? 4000n : 1000n,
  })
  onPhase(
    'signing',
    'Fee estimated. Confirm the transaction in your wallet.',
  )
  const hash = await client
    .writeContract({
      address,
      functionName,
      args,
      value: 0n,
      fees: {
        distribution: feeEstimate.distribution,
        feeValue: feeEstimate.feeValue,
      },
    })
    .catch((cause: unknown) => {
      throw normalizeWalletError(cause)
    })
  onPhase(
    'submitted',
    'Transaction submitted. Waiting for validator consensus.',
    hash,
  )
  const receipt = await client.waitForTransactionReceipt({
    hash,
    waitUntil: 'finalized',
    retries: 120,
    interval: 3000,
  })
  const receiptLike = receipt as unknown as ReceiptLike
  const resultName = resolveExecutionResult(receiptLike)
  if (resultName === ExecutionResult.FINISHED_WITH_ERROR) {
    const detail = executionErrorMessage(receiptLike)
    throw new Error(
      detail
        ? `Contract execution failed: ${detail}`
        : 'Contract execution failed.',
    )
  }
  if (resultName === 'TIMEOUT') {
    throw new Error('The GenLayer transaction timed out.')
  }
  if (resultName === 'NONDET_DISAGREE') {
    throw new Error(
      'Validators could not agree on the proposal evidence.',
    )
  }
  if (resultName !== ExecutionResult.FINISHED_WITH_RETURN) {
    throw new Error(
      resultName
        ? `Unexpected execution result: ${resultName}`
        : 'No execution result returned.',
    )
  }
  onPhase('finalized', 'Finalized on GenLayer StudioNet.', hash)
  return hash
}

type PhaseHandler = (
  phase: TransactionPhase,
  message: string,
  hash?: string,
) => void

export function registerProposal(
  account: string,
  form: ProposalForm,
  onPhase: PhaseHandler,
) {
  return submitTransaction(
    account,
    'register',
    'register_proposal',
    [
      form.proposalId.trim().toLowerCase(),
      form.title.trim(),
      form.proposalUrl.trim(),
    ],
    onPhase,
  )
}

export function addClaim(
  account: string,
  form: ClaimForm,
  onPhase: PhaseHandler,
) {
  return submitTransaction(
    account,
    'addClaim',
    'add_claim',
    [
      form.proposalId.trim().toLowerCase(),
      form.claimText.trim(),
      form.evidenceUrl.trim(),
    ],
    onPhase,
  )
}

export function verifyProposal(
  account: string,
  proposalId: string,
  onPhase: PhaseHandler,
) {
  return submitTransaction(
    account,
    'verify',
    'verify_proposal',
    [proposalId.trim().toLowerCase()],
    onPhase,
  )
}

export function withdrawProposal(
  account: string,
  proposalId: string,
  onPhase: PhaseHandler,
) {
  return submitTransaction(
    account,
    'withdraw',
    'withdraw_proposal',
    [proposalId.trim().toLowerCase()],
    onPhase,
  )
}

export function transactionUrl(hash: string): string {
  return `${EXPLORER_URL}/tx/${hash}`
}
