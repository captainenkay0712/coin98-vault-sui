import { fromB64 } from '@mysten/bcs';
import { SuiClient, getFullnodeUrl } from '@mysten/sui/client';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { getFaucetHost, requestSuiFromFaucetV2 } from '@mysten/sui/faucet';
import { Transaction } from '@mysten/sui/transactions';

import fs from 'fs';
import { describe, it, beforeAll, beforeEach, expect } from 'vitest';
import { RedemptionParams, computeMerkleRootAndProofs } from '../services/merkle.helper';
import { ERRORS, VAULT_PACKAGE_ID, ZERO_ADDRESS, SUI, TOKEN_A, TOKEN_B, TREASURY_CAP_A_ID, TREASURY_CAP_B_ID } from '../services/vault.constants';
import { getOwner, getPendingOwner, getFee, getOwnerReward, getVaults, getAdmins, getEventInfo, getIsRedeemed, mintToken, createMockAccount, getRemainingFeeBalance, getEventRemainingReceivingBalance, getEventRemainingSendingBalance, getRemainingRewardBalance } from '../services/vault.helper';
import { sendTransaction, getBalance } from '../services/utils.helper';

const keystorePath = `${process.env.HOME}/.sui/sui_config/sui.keystore`;
const file = fs.readFileSync(keystorePath, 'utf8');
const allKeys: string[] = JSON.parse(file);

const raw = fromB64(allKeys[0]);
const secretKey = raw.slice(1);

describe('Main Flow', () => {
    const host = getFaucetHost('localnet');
    const client: SuiClient = new SuiClient({ url: getFullnodeUrl('localnet') });

    let keypair: Ed25519Keypair;
    let sender: string;

    let admin_keypair: Ed25519Keypair;
    let admin: string;

    let fake_keypair: Ed25519Keypair;
    let fake_sender: string;

    let new_owner_keypair: Ed25519Keypair;
    let new_owner: string;

    let mock_user_1_keypair: Ed25519Keypair;
    let mock_user_1: string;
    
    let mock_user_2_keypair: Ed25519Keypair;
    let mock_user_2: string;
    
    let mock_user_3_keypair: Ed25519Keypair;
    let mock_user_3: string;

    const fee = 10_000_000;
    const ownerReward = 5_000_000;

    beforeAll(async () => {
        keypair = Ed25519Keypair.fromSecretKey(secretKey);
        sender = keypair.getPublicKey().toSuiAddress();

        admin_keypair = Ed25519Keypair.generate();
        admin = admin_keypair.getPublicKey().toSuiAddress();

        fake_keypair = Ed25519Keypair.generate();
        fake_sender = fake_keypair.getPublicKey().toSuiAddress();

        new_owner_keypair = Ed25519Keypair.generate();
        new_owner= new_owner_keypair.getPublicKey().toSuiAddress();

        mock_user_1_keypair = Ed25519Keypair.generate();
        mock_user_1 = mock_user_1_keypair.getPublicKey().toSuiAddress();

        mock_user_2_keypair = Ed25519Keypair.generate();
        mock_user_2 = mock_user_2_keypair.getPublicKey().toSuiAddress();

        mock_user_3_keypair = Ed25519Keypair.generate();
        mock_user_3 = mock_user_3_keypair.getPublicKey().toSuiAddress();
    
        const [keypairRes, adminRes, fakeRes, newOwnerRes, mockUser1Res, mockUser2Res, mockUser3Res] = await Promise.all([
            requestSuiFromFaucetV2({ host, recipient: sender }),
            requestSuiFromFaucetV2({ host, recipient: admin }),
            requestSuiFromFaucetV2({ host, recipient: fake_sender }),
            requestSuiFromFaucetV2({ host, recipient: new_owner }),
            requestSuiFromFaucetV2({ host, recipient: mock_user_1 }),
            requestSuiFromFaucetV2({ host, recipient: mock_user_2 }),
            requestSuiFromFaucetV2({ host, recipient: mock_user_3 }),
        ]);

        if (keypairRes.status !== 'Success') throw new Error(`Faucet failed for sender: ${JSON.stringify(keypairRes)}`);
        if (adminRes.status !== 'Success') throw new Error(`Faucet failed for admin: ${JSON.stringify(adminRes)}`);
        if (fakeRes.status !== 'Success') throw new Error(`Faucet failed for fake_sender: ${JSON.stringify(fakeRes)}`);
        if (newOwnerRes.status !== 'Success') throw new Error(`Faucet failed for new_owner: ${JSON.stringify(newOwnerRes)}`);
        if (mockUser1Res.status !== 'Success') throw new Error(`Faucet failed for mock_user_1: ${JSON.stringify(mockUser1Res)}`);
        if (mockUser2Res.status !== 'Success') throw new Error(`Faucet failed for mock_user_2: ${JSON.stringify(mockUser2Res)}`);
        if (mockUser3Res.status !== 'Success') throw new Error(`Faucet failed for mock_user_3: ${JSON.stringify(mockUser3Res)}`);
    }, 30_000);

    // describe('Module Factory', () => {
    //     describe('create_factory', () => {
    //         describe('success', () => {
    //             it('should create factory', async () => {
    //                 const tx = new Transaction();
    
    //                 tx.moveCall({
    //                     target: `${VAULT_PACKAGE_ID}::factory::create_factory`,
    //                     arguments: [
    //                         tx.pure.address(sender)
    //                     ],
    //                 });
    
    //                const result = await sendTransaction(client, keypair, tx);
    
    //                 expect(result.effects?.status.status).toBe('success');
    
    //                 const factoryObject: any = result.objectChanges?.find(
    //                     (change) =>
    //                         change.type === 'created' &&
    //                         change.objectType.includes('::factory::Factory')
    //                 );

    //                 const feesObject: any = result.objectChanges?.find(
    //                     (change) =>
    //                         change.type === 'created' &&
    //                         change.objectType.includes('::fees::Fees')
    //                 );
    
    //                 const owner = await getOwner(client, factoryObject);
    //                 const fee = await getFee(client, factoryObject, feesObject);
    //                 const ownerReward = await getOwnerReward(client, factoryObject, feesObject);
                    
    //                 expect(owner).toBe(sender);
    //                 expect(fee).toBe(0);
    //                 expect(ownerReward).toBe(0);
    //             });
    //         })
    
    //         describe('fail', () => {
    //             it('invalid root sender', async () => {
    //                 const tx = new Transaction();
    
    //                 tx.moveCall({
    //                     target: `${VAULT_PACKAGE_ID}::factory::create_factory`,
    //                     arguments: [tx.pure.address(fake_sender)],
    //                 });
    
    //                 const result = await sendTransaction(client, fake_keypair, tx);
                    
    //                 expect(result.effects?.status.status).toBe('failure');
    //                 expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_CALLER_NOT_ROOT);
    //             });
    //         })
    //     })
    
    //     describe('transfer_ownership', () => {
    //         let factoryObject: any;
    
    //         beforeEach(async () => {
    //             const tx = new Transaction();
    
    //             tx.moveCall({
    //                 target: `${VAULT_PACKAGE_ID}::factory::create_factory`,
    //                 arguments: [tx.pure.address(sender)],
    //             });

    //             const result = await sendTransaction(client, keypair, tx);
    
    //             factoryObject = result.objectChanges?.find(
    //                 (change) =>
    //                     change.type === 'created' &&
    //                     change.objectType.includes('::factory::Factory')
    //             );
    //         });
            
    //         describe('success', () => {
    //             it('should transfer ownership', async () => {
    //                 const tx = new Transaction();
    
    //                 tx.moveCall({
    //                     target: `${VAULT_PACKAGE_ID}::factory::transfer_ownership`,
    //                     arguments: [
    //                         tx.sharedObjectRef({
    //                           objectId: factoryObject.objectId,
    //                           initialSharedVersion: factoryObject.version,
    //                           mutable: true,
    //                         }),
    //                         tx.pure.address(new_owner),
    //                     ],
    //                 });

    //                 const result = await sendTransaction(client, keypair, tx);
    
    //                 const owner = await getOwner(client, factoryObject);
    //                 const pending_owner = await getPendingOwner(client, factoryObject);
    
    //                 expect(owner).toBe(sender);
    //                 expect(pending_owner).toBe(new_owner);
    //             });
    //         })
    
    //         describe('fail', () => {
    //             it('non-owner sender', async () => {
    //                 const tx = new Transaction();
    
    //                 tx.moveCall({
    //                     target: `${VAULT_PACKAGE_ID}::factory::transfer_ownership`,
    //                     arguments: [
    //                         tx.sharedObjectRef({
    //                           objectId: factoryObject.objectId,
    //                           initialSharedVersion: factoryObject.version,
    //                           mutable: true,
    //                         }),
    //                         tx.pure.address(fake_sender),
    //                     ],
    //                 });
    
    //                 const result = await sendTransaction(client, fake_keypair, tx);
    
    //                 expect(result.effects?.status.status).toBe('failure')
    //                 expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_OWNABLE_INVALID_OWNER);
    //             });
    //         })
    //     })
    
    //     describe('accept_ownership', () => {
    //         let factoryObject: any;
    
    //         beforeEach(async () => {    
    //             const tx = new Transaction();
    
    //             tx.moveCall({
    //                 target: `${VAULT_PACKAGE_ID}::factory::create_factory`,
    //                 arguments: [tx.pure.address(sender)],
    //             });
    
    //             const result = await sendTransaction(client, keypair, tx);
    
    //             factoryObject = result.objectChanges?.find(
    //                 (change) =>
    //                     change.type === 'created' &&
    //                     change.objectType.includes('::factory::Factory')
    //             );
    
    //             const transferTx = new Transaction();
    
    //             transferTx.moveCall({
    //                 target: `${VAULT_PACKAGE_ID}::factory::transfer_ownership`,
    //                 arguments: [
    //                     transferTx.sharedObjectRef({
    //                       objectId: factoryObject.objectId,
    //                       initialSharedVersion: factoryObject.version,
    //                       mutable: true,
    //                     }),
    //                     transferTx.pure.address(new_owner),
    //                 ],
    //             });

    //             await sendTransaction(client, keypair, transferTx);
    //         });
            
    //         describe('success', () => {
    //             it('should accept ownership', async () => {
    //                 const tx = new Transaction();
    
    //                 tx.moveCall({
    //                     target: `${VAULT_PACKAGE_ID}::factory::accept_ownership`,
    //                     arguments: [
    //                         tx.sharedObjectRef({
    //                           objectId: factoryObject.objectId,
    //                           initialSharedVersion: factoryObject.version,
    //                           mutable: true,
    //                         }),
    //                     ],
    //                 });

    //                 await sendTransaction(client, new_owner_keypair, tx);
    
    //                 const owner = await getOwner(client, factoryObject);
    //                 const pending_owner = await getPendingOwner(client, factoryObject);
    
    //                 expect(owner).toBe(new_owner);
    //                 expect(pending_owner).toBe(ZERO_ADDRESS);
    //             });
    //         })
    
    //         describe('fail', () => {
    //             it('non-pending owner sender', async () => {
    //                 const tx = new Transaction();
    
    //                 tx.moveCall({
    //                     target: `${VAULT_PACKAGE_ID}::factory::accept_ownership`,
    //                     arguments: [
    //                         tx.sharedObjectRef({
    //                           objectId: factoryObject.objectId,
    //                           initialSharedVersion: factoryObject.version,
    //                           mutable: true,
    //                         }),
    //                     ],
    //                 });

    //                 const result = await sendTransaction(client, fake_keypair, tx);
    
    //                 expect(result.effects?.status.status).toBe('failure')
    //                 expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_OWNABLE_INVALID_PENDING_OWNER);
    //             });
    //         })
    //     })
    
    //     describe('set_fee', () => {
    //         let factoryObject: any;
    //         let feesObject: any;
    
    //         beforeEach(async () => {
    //             const tx = new Transaction();
    
    //             tx.moveCall({
    //                 target: `${VAULT_PACKAGE_ID}::factory::create_factory`,
    //                 arguments: [tx.pure.address(sender)],
    //             });
    
    //             const result = await sendTransaction(client, keypair, tx);
    
    //             factoryObject = result.objectChanges?.find(
    //                 (change) =>
    //                     change.type === 'created' &&
    //                     change.objectType.includes('::factory::Factory')
    //             );
    
    //             feesObject = result.objectChanges?.find(
    //                 (change) =>
    //                     change.type === 'created' &&
    //                     change.objectType.includes('::fees::Fees')
    //             );
    //         });
    
    //         describe('success', () => {
    //             it('should set fee', async () => {
    //                 const tx = new Transaction();
    
    //                 tx.moveCall({
    //                     target: `${VAULT_PACKAGE_ID}::factory::set_fee`,
    //                     arguments: [
    //                         tx.sharedObjectRef({
    //                           objectId: factoryObject.objectId,
    //                           initialSharedVersion: factoryObject.version,
    //                           mutable: true,
    //                         }),
    //                         tx.sharedObjectRef({
    //                           objectId: feesObject.objectId,
    //                           initialSharedVersion: feesObject.version,
    //                           mutable: true,
    //                         }),
    //                         tx.pure.u64(fee),
    //                         tx.pure.u64(ownerReward),
    //                     ],
    //                 });
    
    //                 const result = await sendTransaction(client, keypair, tx);
    
    //                 expect(result.effects?.status.status).toBe('success');
    
    //                 const resultFee = await getFee(client, factoryObject, feesObject);
    //                 const resultOwnerReward = await getOwnerReward(client, factoryObject, feesObject);
                    
    //                 expect(resultFee).toBe(fee);
    //                 expect(resultOwnerReward).toBe(ownerReward);
    //             });
    //         })
    
    //         describe('fail', () => {
    //             it('non-owner sender', async () => {
    //                 const tx = new Transaction();
    
    //                 tx.moveCall({
    //                     target: `${VAULT_PACKAGE_ID}::factory::set_fee`,
    //                     arguments: [
    //                         tx.sharedObjectRef({
    //                           objectId: factoryObject.objectId,
    //                           initialSharedVersion: factoryObject.version,
    //                           mutable: true,
    //                         }),
    //                         tx.sharedObjectRef({
    //                           objectId: feesObject.objectId,
    //                           initialSharedVersion: feesObject.version,
    //                           mutable: true,
    //                         }),
    //                         tx.pure.u64(fee),
    //                         tx.pure.u64(ownerReward),
    //                     ],
    //                 });
    
    //                 const result = await sendTransaction(client, fake_keypair, tx);

                    
    //                 expect(result.effects?.status.status).toBe('failure');
    //                 expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_OWNABLE_INVALID_OWNER);
    //             });
    
    //             it('invalid fee', async () => {
    //                 const invalidOwnerReward = fee + 1;
                    
    //                 const tx = new Transaction();
    
    //                 tx.moveCall({
    //                     target: `${VAULT_PACKAGE_ID}::factory::set_fee`,
    //                     arguments: [
    //                         tx.sharedObjectRef({
    //                           objectId: factoryObject.objectId,
    //                           initialSharedVersion: factoryObject.version,
    //                           mutable: true,
    //                         }),
    //                         tx.sharedObjectRef({
    //                           objectId: feesObject.objectId,
    //                           initialSharedVersion: feesObject.version,
    //                           mutable: true,
    //                         }),
    //                         tx.pure.u64(fee),
    //                         tx.pure.u64(invalidOwnerReward),
    //                     ],
    //                 });
    
    //                 const result = await sendTransaction(client, keypair, tx);
                    
    //                 expect(result.effects?.status.status).toBe('failure');
    //                 expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_INVALID_REWARD_AMOUNT);
    //             });
    
    //             it('invalid fees object', async () => {
    //                 const invalidFeesObject = {
    //                     type: 'created',
    //                     sender: '0x0e753adcf1dbf8107f599046ff6e1635220a4ec6f010f68a9535413efe5e4f74',
    //                     owner: { Shared: { initial_shared_version: 32588 } },
    //                     objectType: '0x7ba153fdada63a9813f34ea6bd3c9ba894822c5e430bdf6dbfacfba3ffe9bbc2::fees::Fees',
    //                     objectId: '0x39ca26dbe5140985439f2ee3b5a16b5b92e48a793609323351ea1237f812101b',
    //                     version: '32588',
    //                     digest: '45yi5uVGwkbxghN28QwJnaGBPq2AmEKxs9jzU9BQi2yr'
    //                 }
    
    //                 const tx = new Transaction();
    
    //                 tx.moveCall({
    //                     target: `${VAULT_PACKAGE_ID}::factory::set_fee`,
    //                     arguments: [
    //                         tx.sharedObjectRef({
    //                           objectId: factoryObject.objectId,
    //                           initialSharedVersion: factoryObject.version,
    //                           mutable: true,
    //                         }),
    //                         tx.sharedObjectRef({
    //                           objectId: invalidFeesObject.objectId,
    //                           initialSharedVersion: invalidFeesObject.version,
    //                           mutable: true,
    //                         }),
    //                         tx.pure.u64(fee),
    //                         tx.pure.u64(ownerReward),
    //                     ],
    //                 });
    
    //                 const result = await sendTransaction(client, keypair, tx);
                    
    //                 expect(result.effects?.status.status).toBe('failure');
    //                 expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_INVALID_FEES);
    //             });
    //         })
    //     })
    
    //     describe('create_vault', () => {
    //         let factoryObject: any;
    
    //         beforeEach(async () => {
    //             const tx = new Transaction();
    
    //             tx.moveCall({
    //                 target: `${VAULT_PACKAGE_ID}::factory::create_factory`,
    //                 arguments: [tx.pure.address(sender)],
    //             });
    
    //             const result = await sendTransaction(client, keypair, tx);
    
    //             factoryObject = result.objectChanges?.find(
    //                 (change) =>
    //                     change.type === 'created' &&
    //                     change.objectType.includes('::factory::Factory')
    //             );
    //         });
    
    //         describe('success', () => {
    //             it('should create vault', async () => {
    //                 const vaultOwnerKeyPair = Ed25519Keypair.generate();
    //                 const vaultOwner = vaultOwnerKeyPair.getPublicKey().toSuiAddress();
                    
    //                 const tx = new Transaction();
    
    //                 tx.moveCall({
    //                     target: `${VAULT_PACKAGE_ID}::factory::create_vault`,
    //                     arguments: [
    //                         tx.sharedObjectRef({
    //                           objectId: factoryObject.objectId,
    //                           initialSharedVersion: factoryObject.version,
    //                           mutable: true,
    //                         }),
    //                         tx.pure.address(vaultOwner),
    //                     ],
    //                 });
    
    //                 const result = await sendTransaction(client, keypair, tx);
    
    //                 expect(result.effects?.status.status).toBe('success');
    
    //                 const vaultObject: any = result.objectChanges?.find(
    //                     (change) =>
    //                         change.type === 'created' &&
    //                         change.objectType.includes('::vault::Vault')
    //                 );
    
    //                 const vaults = await getVaults(client, factoryObject);
    //                 const owner = await getOwner(client, vaultObject, `${VAULT_PACKAGE_ID}::vault::owner`);
    //                 const admins = await getAdmins(client, vaultObject);
    
    //                 expect(vaults).toContain(vaultObject?.objectId);
    //                 expect(owner).toBe(vaultOwner);
    //                 expect(admins).toContain(vaultOwner);
    //             });
    //         })
    //     })

    //     describe('withdraw', () => {
    //         let factoryObject: any;
    //         let feesObject: any;
    //         let vaultObject: any;

    //         let receivingCoin: any;
    //         let sendingCoin: any;
            
    //         const eventId: number = 1;
    //         const userCount: number = 3;

    //         let redeemData1: any;

    //         beforeEach(async () => {
    //             const tx = new Transaction();
    
    //             tx.moveCall({
    //                 target: `${VAULT_PACKAGE_ID}::factory::create_factory`,
    //                 arguments: [tx.pure.address(sender)],
    //             });

    //             const result = await sendTransaction(client, keypair, tx);

    //             factoryObject = result.objectChanges?.find(
    //                 (change) =>
    //                     change.type === 'created' &&
    //                     change.objectType.includes('::factory::Factory')
    //             );

    //             feesObject = result.objectChanges?.find(
    //                 (change) =>
    //                     change.type === 'created' &&
    //                     change.objectType.includes('::fees::Fees')
    //             );

    //             const setFeeTx = new Transaction();

    //             setFeeTx.moveCall({
    //                 target: `${VAULT_PACKAGE_ID}::factory::set_fee`,
    //                 arguments: [
    //                     setFeeTx.sharedObjectRef({
    //                         objectId: factoryObject.objectId,
    //                         initialSharedVersion: factoryObject.version,
    //                         mutable: true,
    //                     }),
    //                     setFeeTx.sharedObjectRef({
    //                         objectId: feesObject.objectId,
    //                         initialSharedVersion: feesObject.version,
    //                         mutable: true,
    //                     }),
    //                     setFeeTx.pure.u64(fee),
    //                     setFeeTx.pure.u64(ownerReward),
    //                 ],
    //             });

    //             await sendTransaction(client, keypair, setFeeTx);

    //             const createVaultTx = new Transaction();
    
    //             createVaultTx.moveCall({
    //                 target: `${VAULT_PACKAGE_ID}::factory::create_vault`,
    //                 arguments: [
    //                     createVaultTx.sharedObjectRef({
    //                         objectId: factoryObject.objectId,
    //                         initialSharedVersion: factoryObject.version,
    //                         mutable: true,
    //                     }),
    //                     createVaultTx.pure.address(sender),
    //                 ],
    //             });

    //             const createVaultResult = await sendTransaction(client, keypair, createVaultTx);

    //             vaultObject = createVaultResult.objectChanges?.find(
    //                 (change) =>
    //                     change.type === 'created' &&
    //                     change.objectType.includes('::vault::Vault')
    //             );

    //             receivingCoin = await mintToken(client, keypair, 100_000_000, sender, TREASURY_CAP_A_ID, `${VAULT_PACKAGE_ID}::token_a::mint`);
    //             sendingCoin = await mintToken(client, keypair, 500_000_000, sender, TREASURY_CAP_B_ID, `${VAULT_PACKAGE_ID}::token_b::mint`);

    //             const { receivingCoin: userReceivingCoin1, sendingCoin: userSendingCoin1 } = await createMockAccount(client, keypair, mock_user_1);

    //             const now = BigInt(Date.now());
    //             const entries: RedemptionParams[] = [
    //                 { index: 0, timestamp: now, receipient: mock_user_1, receiving_amount: 1000n, sending_amount: 500n },
    //                 { index: 1, timestamp: now, receipient: mock_user_2, receiving_amount: 2000n, sending_amount: 0n   },
    //                 { index: 2, timestamp: now, receipient: mock_user_3, receiving_amount: 0n,    sending_amount: 100n },
    //             ];

    //             const { root: merkleRoot, proofsByIndex } = computeMerkleRootAndProofs(entries);

    //             redeemData1 = {
    //                 index: entries[0].index,
    //                 timestamp: entries[0].timestamp,
    //                 receipient: entries[0].receipient,
    //                 receiving_amount: entries[0].receiving_amount,
    //                 sending_amount: entries[0].sending_amount,
    //                 proof: proofsByIndex[0],
    //             };

    //             const setAdminsTx = new Transaction();
    
    //             setAdminsTx.moveCall({
    //                 target: `${VAULT_PACKAGE_ID}::vault::set_admins`,
    //                 arguments: [
    //                     setAdminsTx.sharedObjectRef({
    //                         objectId: vaultObject.objectId,
    //                         initialSharedVersion: vaultObject.version,
    //                         mutable: true,
    //                     }),
    //                     setAdminsTx.pure.vector("address", [admin]),
    //                 ],
    //             });

    //             await sendTransaction(client, keypair, setAdminsTx);

    //             const createEventTx = new Transaction();

    //             createEventTx.moveCall({
    //                 target: `${VAULT_PACKAGE_ID}::vault::create_event`,
    //                 arguments: [
    //                     createEventTx.sharedObjectRef({
    //                         objectId: vaultObject.objectId,
    //                         initialSharedVersion: vaultObject.version,
    //                         mutable: true,
    //                     }),
    //                     createEventTx.pure.u64(eventId),
    //                     createEventTx.pure.u16(userCount),
    //                     createEventTx.pure.vector("u8", merkleRoot),
    //                     createEventTx.object(receivingCoin.objectId),
    //                     createEventTx.object(sendingCoin.objectId),
    //                 ],
    //                 typeArguments: [
    //                     TOKEN_A,
    //                     TOKEN_B,
    //                 ],
    //             });

    //             await sendTransaction(client, keypair, createEventTx);

    //             const redeemTx = new Transaction();
    //             const feeCoin = redeemTx.splitCoins(redeemTx.gas, [redeemTx.pure.u64(10_000_000)]);

    //             redeemTx.moveCall({
    //                 target: `${VAULT_PACKAGE_ID}::vault::redeem`,
    //                 arguments: [
    //                     redeemTx.sharedObjectRef({
    //                       objectId: vaultObject.objectId,
    //                       initialSharedVersion: vaultObject.version,
    //                       mutable: true,
    //                     }),
    //                     redeemTx.sharedObjectRef({
    //                         objectId: feesObject.objectId,
    //                         initialSharedVersion: feesObject.version,
    //                         mutable: true,
    //                     }),
    //                     // clock
    //                     redeemTx.object('0x6'),
    //                     redeemTx.pure.u64(eventId),
    //                     redeemTx.pure.u16(redeemData1.index),
    //                     redeemTx.pure.u64(Number(redeemData1.timestamp)),
    //                     redeemTx.pure.address(redeemData1.receipient),
    //                     redeemTx.pure.u64(Number(redeemData1.receiving_amount)),
    //                     redeemTx.pure.u64(Number(redeemData1.sending_amount)),
    //                     redeemTx.pure.vector('vector<u8>', redeemData1.proof),
    //                     redeemTx.object(userSendingCoin1.objectId),
    //                     feeCoin,
    //                 ],
    //                 typeArguments: [
    //                     TOKEN_A,
    //                     TOKEN_B,
    //                 ],
    //             });

    //             await sendTransaction(client, mock_user_1_keypair, redeemTx);
    //         }, 30_000);
            
    //         describe('success', () => {
    //             it('admin withdraw owner reward', async () => {
    //                 const amountToWithdraw = await getRemainingFeeBalance(client, factoryObject, feesObject);
    //                 const receiverBalanceBefore = await getBalance(client, mock_user_1, SUI);

    //                 const tx = new Transaction();

    //                 tx.moveCall({
    //                     target: `${VAULT_PACKAGE_ID}::factory::withdraw`,
    //                     arguments: [
    //                         tx.sharedObjectRef({
    //                           objectId: factoryObject.objectId,
    //                           initialSharedVersion: factoryObject.version,
    //                           mutable: true,
    //                         }),
    //                         tx.sharedObjectRef({
    //                           objectId: feesObject.objectId,
    //                           initialSharedVersion: feesObject.version,
    //                           mutable: true,
    //                         }),
    //                         tx.pure.address(mock_user_1),
    //                         tx.pure.u64(Number(amountToWithdraw)),
    //                     ],
    //                 });

    //                 await sendTransaction(client, keypair, tx);

    //                 const remainingFeeBalance = await getRemainingFeeBalance(client, factoryObject, feesObject);
    //                 const receiverBalanceAfter = await getBalance(client, mock_user_1, SUI);

    //                 expect(remainingFeeBalance).toBe(0);

    //                 const delta = receiverBalanceAfter - receiverBalanceBefore;
    //                 expect(delta).toBe(amountToWithdraw);
    //             });
    //         })
    
    //         describe('fail', () => {
    //             it('non-owner caller', async () => {
    //                 const amountToWithdraw = await getRemainingFeeBalance(client, factoryObject, feesObject) ;

    //                 const tx = new Transaction();

    //                 tx.moveCall({
    //                     target: `${VAULT_PACKAGE_ID}::factory::withdraw`,
    //                     arguments: [
    //                         tx.sharedObjectRef({
    //                           objectId: factoryObject.objectId,
    //                           initialSharedVersion: factoryObject.version,
    //                           mutable: true,
    //                         }),
    //                         tx.sharedObjectRef({
    //                           objectId: feesObject.objectId,
    //                           initialSharedVersion: feesObject.version,
    //                           mutable: true,
    //                         }),
    //                         tx.pure.address(sender),
    //                         tx.pure.u64(Number(amountToWithdraw)),
    //                     ],
    //                 });

    //                 const result = await sendTransaction(client, mock_user_1_keypair, tx);

    //                 expect(result.effects?.status.status).toBe('failure');
    //                 expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_OWNABLE_INVALID_OWNER);
    //             });
    //         })
    //     })
    // })

    describe('Module Vault', () => {
        let factoryObject: any;
        let feesObject: any;
        let vaultObject: any;

        beforeAll(async () => {
            const tx = new Transaction();
    
            tx.moveCall({
                target: `${VAULT_PACKAGE_ID}::factory::create_factory`,
                arguments: [tx.pure.address(sender)],
            });

            const result = await sendTransaction(client, keypair, tx);

            factoryObject = result.objectChanges?.find(
                (change) =>
                    change.type === 'created' &&
                    change.objectType.includes('::factory::Factory')
            );

            feesObject = result.objectChanges?.find(
                (change) =>
                    change.type === 'created' &&
                    change.objectType.includes('::fees::Fees')
            );

            const setFeeTx = new Transaction();

            setFeeTx.moveCall({
                target: `${VAULT_PACKAGE_ID}::factory::set_fee`,
                arguments: [
                    setFeeTx.sharedObjectRef({
                        objectId: factoryObject.objectId,
                        initialSharedVersion: factoryObject.version,
                        mutable: true,
                    }),
                    setFeeTx.sharedObjectRef({
                        objectId: feesObject.objectId,
                        initialSharedVersion: feesObject.version,
                        mutable: true,
                    }),
                    setFeeTx.pure.u64(fee),
                    setFeeTx.pure.u64(ownerReward),
                ],
            });

            await sendTransaction(client, keypair, setFeeTx);
        })

        beforeEach(async () => {
            const tx = new Transaction();
    
            tx.moveCall({
                target: `${VAULT_PACKAGE_ID}::factory::create_vault`,
                arguments: [
                    tx.sharedObjectRef({
                        objectId: factoryObject.objectId,
                        initialSharedVersion: factoryObject.version,
                        mutable: true,
                    }),
                    tx.pure.address(sender),
                ],
            });

            const result = await sendTransaction(client, keypair, tx);

            vaultObject = result.objectChanges?.find(
                (change) =>
                    change.type === 'created' &&
                    change.objectType.includes('::vault::Vault')
            );
        })

        // describe('transfer_ownership', () => {
        //     describe('success', () => {
        //         it('should transfer ownership', async () => {
        //             const new_owner_keypair = Ed25519Keypair.generate();
        //             const new_owner= new_owner_keypair.getPublicKey().toSuiAddress();
    
        //             const tx = new Transaction();
    
        //             tx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::transfer_ownership`,
        //                 arguments: [
        //                     tx.sharedObjectRef({
        //                       objectId: vaultObject.objectId,
        //                       initialSharedVersion: vaultObject.version,
        //                       mutable: true,
        //                     }),
        //                     tx.pure.address(new_owner),
        //                 ],
        //             });

        //             await sendTransaction(client, keypair, tx);
    
        //             const owner = await getOwner(client, vaultObject, `${VAULT_PACKAGE_ID}::vault::owner`);
        //             const pending_owner = await getPendingOwner(client, vaultObject, `${VAULT_PACKAGE_ID}::vault::pending_owner`);
    
        //             expect(owner).toBe(sender);
        //             expect(pending_owner).toBe(new_owner);
        //         });
        //     })
    
        //     describe('fail', () => {
        //         it('non-owner sender', async () => {
        //             const fake_keypair = Ed25519Keypair.generate();
        //             const fake_sender = fake_keypair.getPublicKey().toSuiAddress();
    
        //             await requestSuiFromFaucetV2({ host, recipient: fake_sender });
                    
        //             const tx = new Transaction();
    
        //             tx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::transfer_ownership`,
        //                 arguments: [
        //                     tx.sharedObjectRef({
        //                       objectId: vaultObject.objectId,
        //                       initialSharedVersion: vaultObject.version,
        //                       mutable: true,
        //                     }),
        //                     tx.pure.address(fake_sender),
        //                 ],
        //             });
    
        //             const result = await sendTransaction(client, fake_keypair, tx);
    
        //             expect(result.effects?.status.status).toBe('failure')
        //             expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_OWNABLE_INVALID_OWNER);
        //         });
        //     })
        // })
    
        // describe('accept_ownership', () => {
        //     let new_owner_keypair: any;
        //     let new_owner: any;
    
        //     beforeEach(async () => {
        //         new_owner_keypair = Ed25519Keypair.generate();
        //         new_owner= new_owner_keypair.getPublicKey().toSuiAddress();
    
        //         await requestSuiFromFaucetV2({ host, recipient: new_owner });
    
        //         const tx = new Transaction();
    
        //         tx.moveCall({
        //             target: `${VAULT_PACKAGE_ID}::vault::transfer_ownership`,
        //             arguments: [
        //                 tx.sharedObjectRef({
        //                   objectId: vaultObject.objectId,
        //                   initialSharedVersion: vaultObject.version,
        //                   mutable: true,
        //                 }),
        //                 tx.pure.address(new_owner),
        //             ],
        //         });
    
        //         await sendTransaction(client, keypair, tx);
        //     });
            
        //     describe('success', () => {
        //         it('should accept ownership', async () => {
        //             const tx = new Transaction();
    
        //             tx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::accept_ownership`,
        //                 arguments: [
        //                     tx.sharedObjectRef({
        //                       objectId: vaultObject.objectId,
        //                       initialSharedVersion: vaultObject.version,
        //                       mutable: true,
        //                     }),
        //                 ],
        //             });
    
        //             await sendTransaction(client, new_owner_keypair, tx);
    
        //             const owner = await getOwner(client, vaultObject, `${VAULT_PACKAGE_ID}::vault::owner`);
        //             const pending_owner = await getPendingOwner(client, vaultObject, `${VAULT_PACKAGE_ID}::vault::pending_owner`);
    
        //             expect(owner).toBe(new_owner);
        //             expect(pending_owner).toBe(ZERO_ADDRESS);
        //         });
        //     })
    
        //     describe('fail', () => {
        //         it('non-pending owner sender', async () => {
        //             const fake_keypair = Ed25519Keypair.generate();
        //             const fake_sender = fake_keypair.getPublicKey().toSuiAddress();
    
        //             await requestSuiFromFaucetV2({ host, recipient: fake_sender });
                    
        //             const tx = new Transaction();
    
        //             tx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::accept_ownership`,
        //                 arguments: [
        //                     tx.sharedObjectRef({
        //                       objectId: vaultObject.objectId,
        //                       initialSharedVersion: vaultObject.version,
        //                       mutable: true,
        //                     }),
        //                 ],
        //             });
    
        //             const result = await sendTransaction(client, fake_keypair, tx);
    
        //             expect(result.effects?.status.status).toBe('failure')
        //             expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_OWNABLE_INVALID_PENDING_OWNER);
        //         });
        //     })
        // })

        // describe('set_admins', () => {
        //     const admins = [
        //         '0x0000000000000000000000000000000000000000000000000000000000000001',
        //         '0x0000000000000000000000000000000000000000000000000000000000000002',
        //         '0x0000000000000000000000000000000000000000000000000000000000000003'
        //     ];
    
        //     describe('success', () => {
        //         it('should accept ownership', async () => {
        //             const tx = new Transaction();
    
        //             tx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::set_admins`,
        //                 arguments: [
        //                     tx.sharedObjectRef({
        //                       objectId: vaultObject.objectId,
        //                       initialSharedVersion: vaultObject.version,
        //                       mutable: true,
        //                     }),
        //                     tx.pure.vector("address", admins),
        //                 ],
        //             });
    
        //             await sendTransaction(client, keypair, tx);

        //             const resultAdmins = await getAdmins(client, vaultObject, `${VAULT_PACKAGE_ID}::vault::admins`);

        //             expect(resultAdmins).toEqual(admins);
        //         });
        //     })
    
        //     describe('fail', () => {
        //         it('non-owner sender', async () => {
        //             const tx = new Transaction();

        //             tx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::set_admins`,
        //                 arguments: [
        //                     tx.sharedObjectRef({
        //                       objectId: vaultObject.objectId,
        //                       initialSharedVersion: vaultObject.version,
        //                       mutable: true,
        //                     }),
        //                     tx.pure.vector("address", admins),
        //                 ],
        //             });
    
        //             const result = await sendTransaction(client, fake_keypair, tx);
    
        //             expect(result.effects?.status.status).toBe('failure')
        //             expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_OWNABLE_INVALID_OWNER);
        //         });
        //     })
        // })

        // describe('create_event', () => {
        //     let receivingCoin: any;
        //     let sendingCoin: any;
            
        //     const eventId: number = 1;
        //     const userCount: number = 100;
        //     const merkleRoot: Uint8Array = new Uint8Array(32).fill(0);

        //     beforeEach(async () => {
        //         receivingCoin = await mintToken(client, keypair, 100_000_000, sender, TREASURY_CAP_A_ID, `${VAULT_PACKAGE_ID}::token_a::mint`);
        //         sendingCoin = await mintToken(client, keypair, 500_000_000, sender, TREASURY_CAP_B_ID, `${VAULT_PACKAGE_ID}::token_b::mint`);

        //         const tx = new Transaction();
    
        //         tx.moveCall({
        //             target: `${VAULT_PACKAGE_ID}::vault::set_admins`,
        //             arguments: [
        //                 tx.sharedObjectRef({
        //                     objectId: vaultObject.objectId,
        //                     initialSharedVersion: vaultObject.version,
        //                     mutable: true,
        //                 }),
        //                 tx.pure.vector("address", [admin]),
        //             ],
        //         });

        //         await sendTransaction(client, keypair, tx);
        //     });
            
        //     describe('success', () => {
        //         it('owner create event', async () => {
        //             const tx = new Transaction();

        //             tx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::create_event`,
        //                 arguments: [
        //                     tx.sharedObjectRef({
        //                       objectId: vaultObject.objectId,
        //                       initialSharedVersion: vaultObject.version,
        //                       mutable: true,
        //                     }),
        //                     tx.pure.u64(eventId),
        //                     tx.pure.u16(userCount),
        //                     tx.pure.vector("u8", merkleRoot),
        //                     tx.object(receivingCoin.objectId),
        //                     tx.object(sendingCoin.objectId),
        //                 ],
        //                 typeArguments: [
        //                     TOKEN_A,
        //                     TOKEN_B,
        //                 ],
        //             });
    
        //             await sendTransaction(client, keypair, tx);

        //             const resultEventInfo = await getEventInfo(client, vaultObject, eventId);

        //             expect(resultEventInfo.merkleRoot).toEqual(merkleRoot);
        //             expect(resultEventInfo.receivingType).toEqual(TOKEN_A);
        //             expect(resultEventInfo.sendingType).toEqual(TOKEN_B);
        //             expect(resultEventInfo.isActive).toEqual(true);
        //             expect(resultEventInfo.redemptions).toEqual(Array(userCount).fill(false));
        //         });

        //         it('admin create event', async () => {
        //             const transferObjectCoinTx = new Transaction();

        //             transferObjectCoinTx.transferObjects(
        //                 [
        //                     transferObjectCoinTx.object(receivingCoin.objectId),
        //                     transferObjectCoinTx.object(sendingCoin.objectId)
        //                 ],
        //                 transferObjectCoinTx.pure.address(admin)
        //             );

        //             await sendTransaction(client, keypair, transferObjectCoinTx);

        //             const createEventTx = new Transaction();

        //             createEventTx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::create_event`,
        //                 arguments: [
        //                     createEventTx.sharedObjectRef({
        //                       objectId: vaultObject.objectId,
        //                       initialSharedVersion: vaultObject.version,
        //                       mutable: true,
        //                     }),
        //                     createEventTx.pure.u64(eventId),
        //                     createEventTx.pure.u16(userCount),
        //                     createEventTx.pure.vector("u8", merkleRoot),
        //                     createEventTx.object(receivingCoin.objectId),
        //                     createEventTx.object(sendingCoin.objectId),
        //                 ],
        //                 typeArguments: [
        //                     TOKEN_A,
        //                     TOKEN_B,
        //                 ],
        //             });
    
        //             await sendTransaction(client, admin_keypair, createEventTx);

        //             const resultEventInfo = await getEventInfo(client, vaultObject, eventId);

        //             expect(resultEventInfo.merkleRoot).toEqual(merkleRoot);
        //             expect(resultEventInfo.receivingType).toEqual(TOKEN_A);
        //             expect(resultEventInfo.sendingType).toEqual(TOKEN_B);
        //             expect(resultEventInfo.isActive).toEqual(true);
        //             expect(resultEventInfo.redemptions).toEqual(Array(userCount).fill(false));
        //         });
        //     })
    
        //     describe('fail', () => {
        //         it('non-owner nor admin sender', async () => {
        //             const transferObjectCoinTx = new Transaction();

        //             transferObjectCoinTx.transferObjects(
        //                 [
        //                     transferObjectCoinTx.object(receivingCoin.objectId),
        //                     transferObjectCoinTx.object(sendingCoin.objectId)
        //                 ],
        //                 transferObjectCoinTx.pure.address(fake_sender)
        //             );

        //             await sendTransaction(client, keypair, transferObjectCoinTx);
                    
        //             const createEventTx = new Transaction();

        //             createEventTx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::create_event`,
        //                 arguments: [
        //                     createEventTx.sharedObjectRef({
        //                       objectId: vaultObject.objectId,
        //                       initialSharedVersion: vaultObject.version,
        //                       mutable: true,
        //                     }),
        //                     createEventTx.pure.u64(eventId),
        //                     createEventTx.pure.u16(userCount),
        //                     createEventTx.pure.vector("u8", merkleRoot),
        //                     createEventTx.object(receivingCoin.objectId),
        //                     createEventTx.object(sendingCoin.objectId),
        //                 ],
        //                 typeArguments: [
        //                     TOKEN_A,
        //                     TOKEN_B,
        //                 ],
        //             });
    
        //             const result = await sendTransaction(client, fake_keypair, createEventTx);
    
        //             expect(result.effects?.status.status).toBe('failure')
        //             expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_MUST_BE_OWNER_OR_ADMIN);
        //         }, 30_000);

        //         it('invalid merkle root', async () => {
        //             const wrongMerkleRoot = merkleRoot.slice(1);

        //             const createEventTx = new Transaction();

        //             createEventTx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::create_event`,
        //                 arguments: [
        //                     createEventTx.sharedObjectRef({
        //                       objectId: vaultObject.objectId,
        //                       initialSharedVersion: vaultObject.version,
        //                       mutable: true,
        //                     }),
        //                     createEventTx.pure.u64(eventId),
        //                     createEventTx.pure.u16(userCount),
        //                     createEventTx.pure.vector("u8", wrongMerkleRoot),
        //                     createEventTx.object(receivingCoin.objectId),
        //                     createEventTx.object(sendingCoin.objectId),
        //                 ],
        //                 typeArguments: [
        //                     TOKEN_A,
        //                     TOKEN_B,
        //                 ],
        //             });
    
        //             const result = await sendTransaction(client, keypair, createEventTx);
    
        //             expect(result.effects?.status.status).toBe('failure')
        //             expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_EVENT_INVALID_ROOT_LEN);
        //         });

        //         it('use existed event id', async () => {
        //             const firstCreateEventTx = new Transaction();

        //             firstCreateEventTx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::create_event`,
        //                 arguments: [
        //                     firstCreateEventTx.sharedObjectRef({
        //                       objectId: vaultObject.objectId,
        //                       initialSharedVersion: vaultObject.version,
        //                       mutable: true,
        //                     }),
        //                     firstCreateEventTx.pure.u64(eventId),
        //                     firstCreateEventTx.pure.u16(userCount),
        //                     firstCreateEventTx.pure.vector("u8", merkleRoot),
        //                     firstCreateEventTx.object(receivingCoin.objectId),
        //                     firstCreateEventTx.object(sendingCoin.objectId),
        //                 ],
        //                 typeArguments: [
        //                     TOKEN_A,
        //                     TOKEN_B,
        //                 ],
        //             });
    
        //             await sendTransaction(client, keypair, firstCreateEventTx);

        //             receivingCoin = await mintToken(client, keypair, 100_000_000, sender, TREASURY_CAP_A_ID, `${VAULT_PACKAGE_ID}::token_a::mint`);
        //             sendingCoin = await mintToken(client, keypair, 500_000_000, sender, TREASURY_CAP_B_ID, `${VAULT_PACKAGE_ID}::token_b::mint`);

        //             const secondCreateEventTx = new Transaction();

        //             secondCreateEventTx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::create_event`,
        //                 arguments: [
        //                     secondCreateEventTx.sharedObjectRef({
        //                       objectId: vaultObject.objectId,
        //                       initialSharedVersion: vaultObject.version,
        //                       mutable: true,
        //                     }),
        //                     secondCreateEventTx.pure.u64(eventId),
        //                     secondCreateEventTx.pure.u16(userCount),
        //                     secondCreateEventTx.pure.vector("u8", merkleRoot),
        //                     secondCreateEventTx.object(receivingCoin.objectId),
        //                     secondCreateEventTx.object(sendingCoin.objectId),
        //                 ],
        //                 typeArguments: [
        //                     TOKEN_A,
        //                     TOKEN_B,
        //                 ],
        //             });
    
        //             const result = await sendTransaction(client, keypair, secondCreateEventTx);

        //             expect(result.effects?.status.status).toBe('failure');
        //             expect(result.effects?.abortError?.error_code).toBe(0);
        //         }, 30_000);
        //     })
        // })

        describe('redeem', () => {
            let receivingCoin: any;
            let sendingCoin: any;
            
            let userReceivingCoin1: any;
            let userSendingCoin1: any;
            let userReceivingCoin2: any;
            let userSendingCoin2: any;

            const eventId: number = 1;
            const userCount: number = 3;

            let redeemData1: any;
            let redeemData2: any;

            beforeEach(async () => {
                receivingCoin = await mintToken(client, keypair, 100_000_000, sender, TREASURY_CAP_A_ID, `${VAULT_PACKAGE_ID}::token_a::mint`);
                sendingCoin = await mintToken(client, keypair, 500_000_000, sender, TREASURY_CAP_B_ID, `${VAULT_PACKAGE_ID}::token_b::mint`);

                ({ receivingCoin: userReceivingCoin1, sendingCoin: userSendingCoin1 } = await createMockAccount(client, keypair, mock_user_1));
                ({ receivingCoin: userReceivingCoin2, sendingCoin: userSendingCoin2 } = await createMockAccount(client, keypair, mock_user_2));

                const now = BigInt(Date.now());
                const entries: RedemptionParams[] = [
                    { index: 0, timestamp: now, receipient: mock_user_1, receiving_amount: 1000n, sending_amount: 500n },
                    { index: 1, timestamp: now, receipient: mock_user_2, receiving_amount: 2000n, sending_amount: 0n   },
                    { index: 2, timestamp: now, receipient: mock_user_3, receiving_amount: 0n,    sending_amount: 100n },
                ];

                const { root: merkleRoot, proofsByIndex } = computeMerkleRootAndProofs(entries);

                redeemData1 = {
                    index: entries[0].index,
                    timestamp: entries[0].timestamp,
                    receipient: entries[0].receipient,
                    receiving_amount: entries[0].receiving_amount,
                    sending_amount: entries[0].sending_amount,
                    proof: proofsByIndex[0],
                };

                redeemData2 = {
                    index: entries[1].index,
                    timestamp: entries[1].timestamp,
                    receipient: entries[1].receipient,
                    receiving_amount: entries[1].receiving_amount,
                    sending_amount: entries[1].sending_amount,
                    proof: proofsByIndex[1],
                };

                const setAdminsTx = new Transaction();
    
                setAdminsTx.moveCall({
                    target: `${VAULT_PACKAGE_ID}::vault::set_admins`,
                    arguments: [
                        setAdminsTx.sharedObjectRef({
                            objectId: vaultObject.objectId,
                            initialSharedVersion: vaultObject.version,
                            mutable: true,
                        }),
                        setAdminsTx.pure.vector("address", [admin]),
                    ],
                });

                await sendTransaction(client, keypair, setAdminsTx);

                const createEventTx = new Transaction();

                createEventTx.moveCall({
                    target: `${VAULT_PACKAGE_ID}::vault::create_event`,
                    arguments: [
                        createEventTx.sharedObjectRef({
                            objectId: vaultObject.objectId,
                            initialSharedVersion: vaultObject.version,
                            mutable: true,
                        }),
                        createEventTx.pure.u64(eventId),
                        createEventTx.pure.u16(userCount),
                        createEventTx.pure.vector("u8", merkleRoot),
                        createEventTx.object(receivingCoin.objectId),
                        createEventTx.object(sendingCoin.objectId),
                    ],
                    typeArguments: [
                        TOKEN_A,
                        TOKEN_B,
                    ],
                });

                await sendTransaction(client, keypair, createEventTx);
            }, 30_000);
            
            describe('success', () => {
                it('users redeem', async () => {
                    let isRedeemed1 = await getIsRedeemed(client, vaultObject, eventId, redeemData1.index);
                    let isRedeemed2 = await getIsRedeemed(client, vaultObject, eventId, redeemData2.index);

                    expect(isRedeemed1).toBe(false);
                    expect(isRedeemed2).toBe(false);

                    const receivingBalanceBefore1 = await getBalance(client, mock_user_1, TOKEN_A);
                    const sendingBalanceBefore1 = await getBalance(client, mock_user_1, TOKEN_B);

                    const receivingBalanceBefore2 = await getBalance(client, mock_user_2, TOKEN_A);
                    const sendingBalanceBefore2 = await getBalance(client, mock_user_2, TOKEN_B);

                    const tx1 = new Transaction();
                    const feeCoin1 = tx1.splitCoins(tx1.gas, [tx1.pure.u64(10_000_000)]);

                    tx1.moveCall({
                        target: `${VAULT_PACKAGE_ID}::vault::redeem`,
                        arguments: [
                            tx1.sharedObjectRef({
                              objectId: vaultObject.objectId,
                              initialSharedVersion: vaultObject.version,
                              mutable: true,
                            }),
                            tx1.sharedObjectRef({
                                objectId: feesObject.objectId,
                                initialSharedVersion: feesObject.version,
                                mutable: true,
                            }),
                            // clock
                            tx1.object('0x6'),
                            tx1.pure.u64(eventId),
                            tx1.pure.u16(redeemData1.index),
                            tx1.pure.u64(Number(redeemData1.timestamp)),
                            tx1.pure.address(redeemData1.receipient),
                            tx1.pure.u64(Number(redeemData1.receiving_amount)),
                            tx1.pure.u64(Number(redeemData1.sending_amount)),
                            tx1.pure.vector('vector<u8>', redeemData1.proof),
                            tx1.object(userSendingCoin1.objectId),
                            feeCoin1,
                        ],
                        typeArguments: [
                            TOKEN_A,
                            TOKEN_B,
                        ],
                    });

                    await sendTransaction(client, mock_user_1_keypair, tx1);

                    const tx2 = new Transaction();
                    const feeCoin2 = tx2.splitCoins(tx2.gas, [tx2.pure.u64(10_000_000)]);

                    tx2.moveCall({
                        target: `${VAULT_PACKAGE_ID}::vault::redeem`,
                        arguments: [
                            tx2.sharedObjectRef({
                              objectId: vaultObject.objectId,
                              initialSharedVersion: vaultObject.version,
                              mutable: true,
                            }),
                            tx2.sharedObjectRef({
                                objectId: feesObject.objectId,
                                initialSharedVersion: feesObject.version,
                                mutable: true,
                            }),
                            // clock
                            tx2.object('0x6'),
                            tx2.pure.u64(eventId),
                            tx2.pure.u16(redeemData2.index),
                            tx2.pure.u64(Number(redeemData2.timestamp)),
                            tx2.pure.address(redeemData2.receipient),
                            tx2.pure.u64(Number(redeemData2.receiving_amount)),
                            tx2.pure.u64(Number(redeemData2.sending_amount)),
                            tx2.pure.vector('vector<u8>', redeemData2.proof),
                            tx2.object(userSendingCoin2.objectId),
                            feeCoin2,
                        ],
                        typeArguments: [
                            TOKEN_A,
                            TOKEN_B,
                        ],
                    });

                    await sendTransaction(client, mock_user_2_keypair, tx2);

                    isRedeemed1 = await getIsRedeemed(client, vaultObject, eventId, redeemData1.index);
                    isRedeemed2 = await getIsRedeemed(client, vaultObject, eventId, redeemData2.index);

                    expect(isRedeemed1).toBe(true);
                    expect(isRedeemed2).toBe(true);

                    const receivingBalanceAfter1 = await getBalance(client, mock_user_1, TOKEN_A);
                    const sendingBalanceAfter1 = await getBalance(client, mock_user_1, TOKEN_B);

                    const receivingBalanceAfter2 = await getBalance(client, mock_user_2, TOKEN_A);
                    const sendingBalanceAfter2 = await getBalance(client, mock_user_2, TOKEN_B);

                    expect(receivingBalanceAfter1).toBe(receivingBalanceBefore1 + Number(redeemData1.receiving_amount));
                    expect(sendingBalanceAfter1).toBe(sendingBalanceBefore1 - Number(redeemData1.sending_amount));

                    expect(receivingBalanceAfter2).toBe(receivingBalanceBefore2 + Number(redeemData2.receiving_amount));
                    expect(sendingBalanceAfter2).toBe(sendingBalanceBefore2 - Number(redeemData2.sending_amount));

                    const remainingFeeBalance = await getRemainingFeeBalance(client, factoryObject, feesObject);
                    const remainingRewardBalance = await getRemainingRewardBalance(client, vaultObject);

                    expect(remainingFeeBalance).toBe((fee - ownerReward) * 2);
                    expect(remainingRewardBalance).toBe(ownerReward * 2);
                });

                it('others user redeem', async () => {
                    let isRedeemed = await getIsRedeemed(client, vaultObject, eventId, redeemData1.index);

                    expect(isRedeemed).toBe(false);

                    const receivingBalanceBefore = await getBalance(client, mock_user_1, TOKEN_A);
                    const relayerSendingBalanceBefore = await getBalance(client, mock_user_2, TOKEN_B);

                    const tx = new Transaction();
                    const feeCoin = tx.splitCoins(tx.gas, [tx.pure.u64(10_000_000)]);

                    tx.moveCall({
                        target: `${VAULT_PACKAGE_ID}::vault::redeem`,
                        arguments: [
                            tx.sharedObjectRef({
                              objectId: vaultObject.objectId,
                              initialSharedVersion: vaultObject.version,
                              mutable: true,
                            }),
                            tx.sharedObjectRef({
                                objectId: feesObject.objectId,
                                initialSharedVersion: feesObject.version,
                                mutable: true,
                            }),
                            // clock
                            tx.object('0x6'),
                            tx.pure.u64(eventId),
                            tx.pure.u16(redeemData1.index),
                            tx.pure.u64(Number(redeemData1.timestamp)),
                            tx.pure.address(redeemData1.receipient),
                            tx.pure.u64(Number(redeemData1.receiving_amount)),
                            tx.pure.u64(Number(redeemData1.sending_amount)),
                            tx.pure.vector('vector<u8>', redeemData1.proof),
                            tx.object(userSendingCoin2.objectId),
                            feeCoin,
                        ],
                        typeArguments: [
                            TOKEN_A,
                            TOKEN_B,
                        ],
                    });

                    await sendTransaction(client, mock_user_2_keypair, tx);

                    isRedeemed = await getIsRedeemed(client, vaultObject, eventId, redeemData1.index);

                    expect(isRedeemed).toBe(true);

                    const receivingBalanceAfter = await getBalance(client, mock_user_1, TOKEN_A);
                    const relayerSendingBalanceAfter = await getBalance(client, mock_user_2, TOKEN_B);

                    expect(receivingBalanceAfter).toBe(receivingBalanceBefore + Number(redeemData1.receiving_amount));
                    expect(relayerSendingBalanceAfter).toBe(relayerSendingBalanceBefore - Number(redeemData1.sending_amount));
                });
            })
    
            // describe('fail', () => {
            //     it('invalid proof', async () => {
            //         let isRedeemed = await getIsRedeemed(client, vaultObject, eventId, redeemData1.index);

            //         expect(isRedeemed).toBe(false);

            //         const tx = new Transaction();
            //         const feeCoin = tx.splitCoins(tx.gas, [tx.pure.u64(10_000_000)]);

            //         tx.moveCall({
            //             target: `${VAULT_PACKAGE_ID}::vault::redeem`,
            //             arguments: [
            //                 tx.sharedObjectRef({
            //                   objectId: vaultObject.objectId,
            //                   initialSharedVersion: vaultObject.version,
            //                   mutable: true,
            //                 }),
            //                 tx.sharedObjectRef({
            //                     objectId: feesObject.objectId,
            //                     initialSharedVersion: feesObject.version,
            //                     mutable: true,
            //                 }),
            //                 // clock
            //                 tx.object('0x6'),
            //                 tx.pure.u64(eventId),
            //                 tx.pure.u16(redeemData1.index),
            //                 tx.pure.u64(Number(redeemData1.timestamp)),
            //                 tx.pure.address(redeemData1.receipient),
            //                 tx.pure.u64(Number(redeemData1.receiving_amount)),
            //                 tx.pure.u64(Number(redeemData1.sending_amount)),
            //                 // Mismatch proof (use user2 proof)
            //                 tx.pure.vector('vector<u8>', redeemData2.proof),
            //                 tx.object(userSendingCoin1.objectId),
            //                 feeCoin,
            //             ],
            //             typeArguments: [
            //                 TOKEN_A,
            //                 TOKEN_B,
            //             ],
            //         });

            //         const result = await sendTransaction(client, mock_user_1_keypair, tx);

            //         expect(result.effects?.status.status).toBe('failure')
            //         expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_EVENT_INVALID_PROOF);
            //     }, 30_000);

            //     it('future timestamp (locked by schedule)', async () => {
            //         let isRedeemed = await getIsRedeemed(client, vaultObject, eventId, redeemData1.index);
            //         expect(isRedeemed).toBe(false);

            //         const futureTs = Number(redeemData1.timestamp) + 3_600_000; // +1h

            //         const tx = new Transaction();
            //         const feeCoin = tx.splitCoins(tx.gas, [tx.pure.u64(10_000_000)]);

            //         tx.moveCall({
            //             target: `${VAULT_PACKAGE_ID}::vault::redeem`,
            //             arguments: [
            //                 tx.sharedObjectRef({
            //                   objectId: vaultObject.objectId,
            //                   initialSharedVersion: vaultObject.version,
            //                   mutable: true,
            //                 }),
            //                 tx.sharedObjectRef({
            //                     objectId: feesObject.objectId,
            //                     initialSharedVersion: feesObject.version,
            //                     mutable: true,
            //                 }),
            //                 tx.object('0x6'),
            //                 tx.pure.u64(eventId),
            //                 tx.pure.u16(redeemData1.index),
            //                 tx.pure.u64(futureTs),
            //                 tx.pure.address(redeemData1.receipient),
            //                 tx.pure.u64(Number(redeemData1.receiving_amount)),
            //                 tx.pure.u64(Number(redeemData1.sending_amount)),
            //                 tx.pure.vector('vector<u8>', redeemData1.proof),
            //                 tx.object(userSendingCoin1.objectId),
            //                 feeCoin,
            //             ],
            //             typeArguments: [
            //                 TOKEN_A,
            //                 TOKEN_B,
            //             ],
            //         });

            //         const result = await sendTransaction(client, mock_user_1_keypair, tx);
            //         expect(result.effects?.status.status).toBe('failure');
            //         expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_SCHEDULE_LOCKED);
            //     }, 30_000);

            //     it('schedule locked (status = false)', async () => {
            //         // lock event first
            //         const lockTx = new Transaction();
            //         lockTx.moveCall({
            //             target: `${VAULT_PACKAGE_ID}::vault::set_event_status`,
            //             arguments: [
            //                 lockTx.sharedObjectRef({
            //                   objectId: vaultObject.objectId,
            //                   initialSharedVersion: vaultObject.version,
            //                   mutable: true,
            //                 }),
            //                 lockTx.pure.u64(eventId),
            //                 lockTx.pure.bool(false),
            //             ],
            //         });
            //         await sendTransaction(client, keypair, lockTx);

            //         const tx = new Transaction();
            //         const feeCoin = tx.splitCoins(tx.gas, [tx.pure.u64(10_000_000)]);

            //         tx.moveCall({
            //             target: `${VAULT_PACKAGE_ID}::vault::redeem`,
            //             arguments: [
            //                 tx.sharedObjectRef({
            //                   objectId: vaultObject.objectId,
            //                   initialSharedVersion: vaultObject.version,
            //                   mutable: true,
            //                 }),
            //                 tx.sharedObjectRef({
            //                     objectId: feesObject.objectId,
            //                     initialSharedVersion: feesObject.version,
            //                     mutable: true,
            //                 }),
            //                 tx.object('0x6'),
            //                 tx.pure.u64(eventId),
            //                 tx.pure.u16(redeemData1.index),
            //                 tx.pure.u64(Number(redeemData1.timestamp)),
            //                 tx.pure.address(redeemData1.receipient),
            //                 tx.pure.u64(Number(redeemData1.receiving_amount)),
            //                 tx.pure.u64(Number(redeemData1.sending_amount)),
            //                 tx.pure.vector('vector<u8>', redeemData1.proof),
            //                 tx.object(userSendingCoin1.objectId),
            //                 feeCoin,
            //             ],
            //             typeArguments: [
            //                 TOKEN_A,
            //                 TOKEN_B,
            //             ],
            //         });

            //         const result = await sendTransaction(client, mock_user_1_keypair, tx);
            //         expect(result.effects?.status.status).toBe('failure');
            //         expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_SCHEDULE_LOCKED);
            //     }, 30_000);

            //     it('zero recipient address', async () => {
            //         let isRedeemed = await getIsRedeemed(client, vaultObject, eventId, redeemData1.index);
            //         expect(isRedeemed).toBe(false);

            //         const tx = new Transaction();
            //         const feeCoin = tx.splitCoins(tx.gas, [tx.pure.u64(10_000_000)]);

            //         tx.moveCall({
            //             target: `${VAULT_PACKAGE_ID}::vault::redeem`,
            //             arguments: [
            //                 tx.sharedObjectRef({
            //                   objectId: vaultObject.objectId,
            //                   initialSharedVersion: vaultObject.version,
            //                   mutable: true,
            //                 }),
            //                 tx.sharedObjectRef({
            //                     objectId: feesObject.objectId,
            //                     initialSharedVersion: feesObject.version,
            //                     mutable: true,
            //                 }),
            //                 tx.object('0x6'),
            //                 tx.pure.u64(eventId),
            //                 tx.pure.u16(redeemData1.index),
            //                 tx.pure.u64(Number(redeemData1.timestamp)),
            //                 tx.pure.address(ZERO_ADDRESS),
            //                 tx.pure.u64(Number(redeemData1.receiving_amount)),
            //                 tx.pure.u64(Number(redeemData1.sending_amount)),
            //                 tx.pure.vector('vector<u8>', redeemData1.proof),
            //                 tx.object(userSendingCoin1.objectId),
            //                 feeCoin,
            //             ],
            //             typeArguments: [
            //                 TOKEN_A,
            //                 TOKEN_B,
            //             ],
            //         });

            //         const result = await sendTransaction(client, mock_user_1_keypair, tx);
            //         expect(result.effects?.status.status).toBe('failure');
            //         expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_INVALID_SCHEDULE);
            //     }, 30_000);

            //     it('invalid caller', async () => {
            //         let isRedeemed = await getIsRedeemed(client, vaultObject, eventId, redeemData1.index);

            //         expect(isRedeemed).toBe(false);

            //         const { receivingCoin: userReceivingCoin, sendingCoin: userSendingCoin } = await createMockAccount(client, keypair, admin);

            //         const tx = new Transaction();
            //         const feeCoin = tx.splitCoins(tx.gas, [tx.pure.u64(10_000_000)]);

            //         tx.moveCall({
            //             target: `${VAULT_PACKAGE_ID}::vault::redeem`,
            //             arguments: [
            //                 tx.sharedObjectRef({
            //                   objectId: vaultObject.objectId,
            //                   initialSharedVersion: vaultObject.version,
            //                   mutable: true,
            //                 }),
            //                 tx.sharedObjectRef({
            //                     objectId: feesObject.objectId,
            //                     initialSharedVersion: feesObject.version,
            //                     mutable: true,
            //                 }),
            //                 // clock
            //                 tx.object('0x6'),
            //                 tx.pure.u64(eventId),
            //                 tx.pure.u16(redeemData1.index),
            //                 tx.pure.u64(Number(redeemData1.timestamp)),
            //                 tx.pure.address(admin),
            //                 tx.pure.u64(Number(redeemData1.receiving_amount)),
            //                 tx.pure.u64(Number(redeemData1.sending_amount)),
            //                 tx.pure.vector('vector<u8>', redeemData1.proof),
            //                 tx.object(userSendingCoin.objectId),
            //                 feeCoin,
            //             ],
            //             typeArguments: [
            //                 TOKEN_A,
            //                 TOKEN_B,
            //             ],
            //         });

            //         const result = await sendTransaction(client, admin_keypair, tx);

            //         expect(result.effects?.status.status).toBe('failure')
            //         expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_EVENT_INVALID_PROOF);
            //     }, 30_000);

            //     it('redeem twice', async () => {
            //         let isRedeemed = await getIsRedeemed(client, vaultObject, eventId, redeemData1.index);

            //         expect(isRedeemed).toBe(false);

            //         const firstRedeemTx = new Transaction();
            //         const feeCoin1 = firstRedeemTx.splitCoins(firstRedeemTx.gas, [firstRedeemTx.pure.u64(10_000_000)]);

            //         firstRedeemTx.moveCall({
            //             target: `${VAULT_PACKAGE_ID}::vault::redeem`,
            //             arguments: [
            //                 firstRedeemTx.sharedObjectRef({
            //                   objectId: vaultObject.objectId,
            //                   initialSharedVersion: vaultObject.version,
            //                   mutable: true,
            //                 }),
            //                 firstRedeemTx.sharedObjectRef({
            //                     objectId: feesObject.objectId,
            //                     initialSharedVersion: feesObject.version,
            //                     mutable: true,
            //                 }),
            //                 // clock
            //                 firstRedeemTx.object('0x6'),
            //                 firstRedeemTx.pure.u64(eventId),
            //                 firstRedeemTx.pure.u16(redeemData1.index),
            //                 firstRedeemTx.pure.u64(Number(redeemData1.timestamp)),
            //                 firstRedeemTx.pure.address(redeemData1.receipient),
            //                 firstRedeemTx.pure.u64(Number(redeemData1.receiving_amount)),
            //                 firstRedeemTx.pure.u64(Number(redeemData1.sending_amount)),
            //                 firstRedeemTx.pure.vector('vector<u8>', redeemData1.proof),
            //                 firstRedeemTx.object(userSendingCoin1.objectId),
            //                 feeCoin1,
            //             ],
            //             typeArguments: [
            //                 TOKEN_A,
            //                 TOKEN_B,
            //             ],
            //         });

            //         await sendTransaction(client, mock_user_1_keypair, firstRedeemTx);

            //         isRedeemed = await getIsRedeemed(client, vaultObject, eventId, redeemData1.index);
            //         expect(isRedeemed).toBe(true);

            //         const secondRedeemTx = new Transaction();
            //         const feeCoin2 = secondRedeemTx.splitCoins(secondRedeemTx.gas, [secondRedeemTx.pure.u64(10_000_000)]);

            //         secondRedeemTx.moveCall({
            //             target: `${VAULT_PACKAGE_ID}::vault::redeem`,
            //             arguments: [
            //                 secondRedeemTx.sharedObjectRef({
            //                   objectId: vaultObject.objectId,
            //                   initialSharedVersion: vaultObject.version,
            //                   mutable: true,
            //                 }),
            //                 secondRedeemTx.sharedObjectRef({
            //                     objectId: feesObject.objectId,
            //                     initialSharedVersion: feesObject.version,
            //                     mutable: true,
            //                 }),
            //                 // clock
            //                 secondRedeemTx.object('0x6'),
            //                 secondRedeemTx.pure.u64(eventId),
            //                 secondRedeemTx.pure.u16(redeemData1.index),
            //                 secondRedeemTx.pure.u64(Number(redeemData1.timestamp)),
            //                 secondRedeemTx.pure.address(redeemData1.receipient),
            //                 secondRedeemTx.pure.u64(Number(redeemData1.receiving_amount)),
            //                 secondRedeemTx.pure.u64(Number(redeemData1.sending_amount)),
            //                 secondRedeemTx.pure.vector('vector<u8>', redeemData1.proof),
            //                 secondRedeemTx.object(userSendingCoin1.objectId),
            //                 feeCoin2,
            //             ],
            //             typeArguments: [
            //                 TOKEN_A,
            //                 TOKEN_B,
            //             ],
            //         });

            //         let result = await sendTransaction(client, mock_user_1_keypair, secondRedeemTx);

            //         expect(result.effects?.status.status).toBe('failure')
            //         expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_EVENT_REDEEMED);
            //     }, 30_000);
            // })
        })

        // describe('withdraw_receiving_coin_from_event', () => {
        //     let receivingCoin: any;
        //     let sendingCoin: any;
            
        //     const eventId: number = 1;
        //     const userCount: number = 3;

        //     beforeEach(async () => {
        //         receivingCoin = await mintToken(client, keypair, 100_000_000, sender, TREASURY_CAP_A_ID, `${VAULT_PACKAGE_ID}::token_a::mint`);
        //         sendingCoin = await mintToken(client, keypair, 500_000_000, sender, TREASURY_CAP_B_ID, `${VAULT_PACKAGE_ID}::token_b::mint`);

        //         const now = BigInt(Date.now());
        //         const entries: RedemptionParams[] = [
        //             { index: 0, timestamp: now, receipient: mock_user_1, receiving_amount: 1000n, sending_amount: 500n },
        //             { index: 1, timestamp: now, receipient: mock_user_2, receiving_amount: 2000n, sending_amount: 0n   },
        //             { index: 2, timestamp: now, receipient: mock_user_3, receiving_amount: 0n,    sending_amount: 100n },
        //         ];

        //         const { root: merkleRoot } = computeMerkleRootAndProofs(entries);

        //         const setAdminsTx = new Transaction();
    
        //         setAdminsTx.moveCall({
        //             target: `${VAULT_PACKAGE_ID}::vault::set_admins`,
        //             arguments: [
        //                 setAdminsTx.sharedObjectRef({
        //                     objectId: vaultObject.objectId,
        //                     initialSharedVersion: vaultObject.version,
        //                     mutable: true,
        //                 }),
        //                 setAdminsTx.pure.vector("address", [admin]),
        //             ],
        //         });

        //         await sendTransaction(client, keypair, setAdminsTx);

        //         const createEventTx = new Transaction();

        //         createEventTx.moveCall({
        //             target: `${VAULT_PACKAGE_ID}::vault::create_event`,
        //             arguments: [
        //                 createEventTx.sharedObjectRef({
        //                     objectId: vaultObject.objectId,
        //                     initialSharedVersion: vaultObject.version,
        //                     mutable: true,
        //                 }),
        //                 createEventTx.pure.u64(eventId),
        //                 createEventTx.pure.u16(userCount),
        //                 createEventTx.pure.vector("u8", merkleRoot),
        //                 createEventTx.object(receivingCoin.objectId),
        //                 createEventTx.object(sendingCoin.objectId),
        //             ],
        //             typeArguments: [
        //                 TOKEN_A,
        //                 TOKEN_B,
        //             ],
        //         });

        //         await sendTransaction(client, keypair, createEventTx);
        //     }, 30_000);
            
        //     describe('success', () => {
        //         it('admin withdraw sending coin from event', async () => {
        //             const tx = new Transaction();

        //             tx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::withdraw_receiving_coin_from_event`,
        //                 arguments: [
        //                     tx.sharedObjectRef({
        //                         objectId: vaultObject.objectId,
        //                         initialSharedVersion: vaultObject.version,
        //                         mutable: true,
        //                     }),
        //                     tx.pure.u64(eventId),
        //                     tx.pure.address(admin),
        //                     tx.pure.u64(100_000_000),
        //                 ],
        //                 typeArguments: [
        //                     TOKEN_A,
        //                 ],
        //             });

        //             const adminBalanceBeforeA = await getBalance(client, admin, TOKEN_A);

        //             const result = await sendTransaction(client, admin_keypair, tx);

        //             expect(result.effects?.status.status).toBe('success');

        //             const createdCoinA: any = result.objectChanges?.find(
        //                 (c: any) => c.type === 'created' && 
        //                 c.objectType === `0x2::coin::Coin<${TOKEN_A}>`
        //             );

        //             expect(!!createdCoinA).toBe(true);
        //             expect(createdCoinA.owner?.AddressOwner?.owner || createdCoinA.owner?.AddressOwner).toBe(admin);

        //             const adminBalanceAfterA = await getBalance(client, admin, TOKEN_A);
        //             expect(adminBalanceAfterA).toBe(adminBalanceBeforeA + 100_000_000);
        //         });
        //     })
    
        //     describe('fail', () => {
        //         it('invalid caller', async () => {
        //             const tx = new Transaction();

        //             tx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::withdraw_receiving_coin_from_event`,
        //                 arguments: [
        //                     tx.sharedObjectRef({
        //                         objectId: vaultObject.objectId,
        //                         initialSharedVersion: vaultObject.version,
        //                         mutable: true,
        //                     }),
        //                     tx.pure.u64(eventId),
        //                     tx.pure.address(mock_user_1),
        //                     tx.pure.u64(100_000_000),
        //                 ],
        //                 typeArguments: [
        //                     TOKEN_A,
        //                 ],
        //             });

        //             const result = await sendTransaction(client, mock_user_1_keypair, tx);

        //             expect(result.effects?.status.status).toBe('failure')
        //             expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_MUST_BE_OWNER_OR_ADMIN);
        //         }, 30_000);

        //         it('invalid amount', async () => {
        //             const tx = new Transaction();

        //             tx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::withdraw_receiving_coin_from_event`,
        //                 arguments: [
        //                     tx.sharedObjectRef({
        //                         objectId: vaultObject.objectId,
        //                         initialSharedVersion: vaultObject.version,
        //                         mutable: true,
        //                     }),
        //                     tx.pure.u64(eventId),
        //                     tx.pure.address(admin),
        //                     tx.pure.u64(200_000_000),
        //                 ],
        //                 typeArguments: [
        //                     TOKEN_A,
        //                 ],
        //             });

        //             const result = await sendTransaction(client, admin_keypair, tx);

        //             expect(result.effects?.status.status).toBe('failure')
        //             expect(result.effects?.abortError?.error_code).toBe(2);
        //         }, 30_000);
        //     })
        // })

        // describe('withdraw_sending_coin_from_event', () => {
        //     let receivingCoin: any;
        //     let sendingCoin: any;
            
        //     const eventId: number = 1;
        //     const userCount: number = 3;

        //     beforeEach(async () => {
        //         receivingCoin = await mintToken(client, keypair, 100_000_000, sender, TREASURY_CAP_A_ID, `${VAULT_PACKAGE_ID}::token_a::mint`);
        //         sendingCoin = await mintToken(client, keypair, 500_000_000, sender, TREASURY_CAP_B_ID, `${VAULT_PACKAGE_ID}::token_b::mint`);

        //         const now = BigInt(Date.now());
        //         const entries: RedemptionParams[] = [
        //             { index: 0, timestamp: now, receipient: mock_user_1, receiving_amount: 1000n, sending_amount: 500n },
        //             { index: 1, timestamp: now, receipient: mock_user_2, receiving_amount: 2000n, sending_amount: 0n   },
        //             { index: 2, timestamp: now, receipient: mock_user_3, receiving_amount: 0n,    sending_amount: 100n },
        //         ];

        //         const { root: merkleRoot } = computeMerkleRootAndProofs(entries);

        //         const setAdminsTx = new Transaction();
    
        //         setAdminsTx.moveCall({
        //             target: `${VAULT_PACKAGE_ID}::vault::set_admins`,
        //             arguments: [
        //                 setAdminsTx.sharedObjectRef({
        //                     objectId: vaultObject.objectId,
        //                     initialSharedVersion: vaultObject.version,
        //                     mutable: true,
        //                 }),
        //                 setAdminsTx.pure.vector("address", [admin]),
        //             ],
        //         });

        //         await sendTransaction(client, keypair, setAdminsTx);

        //         const createEventTx = new Transaction();

        //         createEventTx.moveCall({
        //             target: `${VAULT_PACKAGE_ID}::vault::create_event`,
        //             arguments: [
        //                 createEventTx.sharedObjectRef({
        //                     objectId: vaultObject.objectId,
        //                     initialSharedVersion: vaultObject.version,
        //                     mutable: true,
        //                 }),
        //                 createEventTx.pure.u64(eventId),
        //                 createEventTx.pure.u16(userCount),
        //                 createEventTx.pure.vector("u8", merkleRoot),
        //                 createEventTx.object(receivingCoin.objectId),
        //                 createEventTx.object(sendingCoin.objectId),
        //             ],
        //             typeArguments: [
        //                 TOKEN_A,
        //                 TOKEN_B,
        //             ],
        //         });

        //         await sendTransaction(client, keypair, createEventTx);
        //     }, 30_000);
            
        //     describe('success', () => {
        //         it('admin withdraw sending coin from event', async () => {
        //             const tx = new Transaction();

        //             tx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::withdraw_sending_coin_from_event`,
        //                 arguments: [
        //                     tx.sharedObjectRef({
        //                         objectId: vaultObject.objectId,
        //                         initialSharedVersion: vaultObject.version,
        //                         mutable: true,
        //                     }),
        //                     tx.pure.u64(eventId),
        //                     tx.pure.address(admin),
        //                     tx.pure.u64(400_000_000),
        //                 ],
        //                 typeArguments: [
        //                     TOKEN_B,    
        //                 ],
        //             });

        //             const adminBalanceBeforeB = await getBalance(client, admin, TOKEN_B);

        //             const result = await sendTransaction(client, admin_keypair, tx);

        //             expect(result.effects?.status.status).toBe('success');

        //             const createdCoinB: any = result.objectChanges?.find(
        //                 (c: any) => c.type === 'created' && 
        //                 c.objectType === `0x2::coin::Coin<${TOKEN_B}>`
        //             );

        //             expect(!!createdCoinB).toBe(true);
        //             expect(createdCoinB.owner?.AddressOwner?.owner || createdCoinB.owner?.AddressOwner).toBe(admin);

        //             const adminBalanceAfterB = await getBalance(client, admin, TOKEN_B);
        //             expect(adminBalanceAfterB).toBe(adminBalanceBeforeB + 400_000_000);
        //         });
        //     })
    
        //     describe('fail', () => {
        //         it('invalid caller', async () => {
        //             const tx = new Transaction();

        //             tx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::withdraw_sending_coin_from_event`,
        //                 arguments: [
        //                     tx.sharedObjectRef({
        //                         objectId: vaultObject.objectId,
        //                         initialSharedVersion: vaultObject.version,
        //                         mutable: true,
        //                     }),
        //                     tx.pure.u64(eventId),
        //                     tx.pure.address(mock_user_1),
        //                     tx.pure.u64(400_000_000),
        //                 ],
        //                 typeArguments: [
        //                     TOKEN_B,
        //                 ],
        //             });

        //             const result = await sendTransaction(client, mock_user_1_keypair, tx);

        //             expect(result.effects?.status.status).toBe('failure')
        //             expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_MUST_BE_OWNER_OR_ADMIN);
        //         }, 30_000);

        //         it('invalid amount', async () => {
        //             const tx = new Transaction();

        //             tx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::withdraw_sending_coin_from_event`,
        //                 arguments: [
        //                     tx.sharedObjectRef({
        //                         objectId: vaultObject.objectId,
        //                         initialSharedVersion: vaultObject.version,
        //                         mutable: true,
        //                     }),
        //                     tx.pure.u64(eventId),
        //                     tx.pure.address(admin),
        //                     tx.pure.u64(600_000_000),
        //                 ],
        //                 typeArguments: [
        //                     TOKEN_B,
        //                 ],
        //             });

        //             const result = await sendTransaction(client, admin_keypair, tx);

        //             expect(result.effects?.status.status).toBe('failure')
        //             expect(result.effects?.abortError?.error_code).toBe(2);
        //         }, 30_000);
        //     })
        // })

        // describe('withdraw_reward', () => {
        //     let receivingCoin: any;
        //     let sendingCoin: any;
            
        //     const eventId: number = 1;
        //     const userCount: number = 3;

        //     let redeemData1: any;

        //     beforeEach(async () => {
        //         receivingCoin = await mintToken(client, keypair, 100_000_000, sender, TREASURY_CAP_A_ID, `${VAULT_PACKAGE_ID}::token_a::mint`);
        //         sendingCoin = await mintToken(client, keypair, 500_000_000, sender, TREASURY_CAP_B_ID, `${VAULT_PACKAGE_ID}::token_b::mint`);

        //         const { receivingCoin: userReceivingCoin1, sendingCoin: userSendingCoin1 } = await createMockAccount(client, keypair, mock_user_1);

        //         const now = BigInt(Date.now());
        //         const entries: RedemptionParams[] = [
        //             { index: 0, timestamp: now, receipient: mock_user_1, receiving_amount: 1000n, sending_amount: 500n },
        //             { index: 1, timestamp: now, receipient: mock_user_2, receiving_amount: 2000n, sending_amount: 0n   },
        //             { index: 2, timestamp: now, receipient: mock_user_3, receiving_amount: 0n,    sending_amount: 100n },
        //         ];

        //         const { root: merkleRoot, proofsByIndex } = computeMerkleRootAndProofs(entries);

        //         redeemData1 = {
        //             index: entries[0].index,
        //             timestamp: entries[0].timestamp,
        //             receipient: entries[0].receipient,
        //             receiving_amount: entries[0].receiving_amount,
        //             sending_amount: entries[0].sending_amount,
        //             proof: proofsByIndex[0],
        //         };

        //         const setAdminsTx = new Transaction();
    
        //         setAdminsTx.moveCall({
        //             target: `${VAULT_PACKAGE_ID}::vault::set_admins`,
        //             arguments: [
        //                 setAdminsTx.sharedObjectRef({
        //                     objectId: vaultObject.objectId,
        //                     initialSharedVersion: vaultObject.version,
        //                     mutable: true,
        //                 }),
        //                 setAdminsTx.pure.vector("address", [admin]),
        //             ],
        //         });

        //         await sendTransaction(client, keypair, setAdminsTx);

        //         const createEventTx = new Transaction();

        //         createEventTx.moveCall({
        //             target: `${VAULT_PACKAGE_ID}::vault::create_event`,
        //             arguments: [
        //                 createEventTx.sharedObjectRef({
        //                     objectId: vaultObject.objectId,
        //                     initialSharedVersion: vaultObject.version,
        //                     mutable: true,
        //                 }),
        //                 createEventTx.pure.u64(eventId),
        //                 createEventTx.pure.u16(userCount),
        //                 createEventTx.pure.vector("u8", merkleRoot),
        //                 createEventTx.object(receivingCoin.objectId),
        //                 createEventTx.object(sendingCoin.objectId),
        //             ],
        //             typeArguments: [
        //                 TOKEN_A,
        //                 TOKEN_B,
        //             ],
        //         });

        //         await sendTransaction(client, keypair, createEventTx);

        //         const redeemTx = new Transaction();
        //         const feeCoin = redeemTx.splitCoins(redeemTx.gas, [redeemTx.pure.u64(10_000_000)]);

        //         redeemTx.moveCall({
        //             target: `${VAULT_PACKAGE_ID}::vault::redeem`,
        //             arguments: [
        //                 redeemTx.sharedObjectRef({
        //                   objectId: vaultObject.objectId,
        //                   initialSharedVersion: vaultObject.version,
        //                   mutable: true,
        //                 }),
        //                 redeemTx.sharedObjectRef({
        //                     objectId: feesObject.objectId,
        //                     initialSharedVersion: feesObject.version,
        //                     mutable: true,
        //                 }),
        //                 // clock
        //                 redeemTx.object('0x6'),
        //                 redeemTx.pure.u64(eventId),
        //                 redeemTx.pure.u16(redeemData1.index),
        //                 redeemTx.pure.u64(Number(redeemData1.timestamp)),
        //                 redeemTx.pure.address(redeemData1.receipient),
        //                 redeemTx.pure.u64(Number(redeemData1.receiving_amount)),
        //                 redeemTx.pure.u64(Number(redeemData1.sending_amount)),
        //                 redeemTx.pure.vector('vector<u8>', redeemData1.proof),
        //                 redeemTx.object(userSendingCoin1.objectId),
        //                 feeCoin,
        //             ],
        //             typeArguments: [
        //                 TOKEN_A,
        //                 TOKEN_B,
        //             ],
        //         });

        //         await sendTransaction(client, mock_user_1_keypair, redeemTx);
        //     }, 30_000);
            
        //     describe('success', () => {
        //         it('admin withdraw owner reward', async () => {
        //             const amountToWithdraw = await getRemainingRewardBalance(client, vaultObject);
        //             const receiverBalanceBefore = await getBalance(client, mock_user_1, SUI);

        //             const tx = new Transaction();

        //             tx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::withdraw_reward`,
        //                 arguments: [
        //                     tx.sharedObjectRef({
        //                       objectId: vaultObject.objectId,
        //                       initialSharedVersion: vaultObject.version,
        //                       mutable: true,
        //                     }),
        //                     tx.pure.address(mock_user_1),
        //                     tx.pure.u64(Number(amountToWithdraw)),
        //                 ],
        //             });

        //             await sendTransaction(client, admin_keypair, tx);

        //             const remainingRewardBalance = await getRemainingRewardBalance(client, vaultObject);
        //             const receiverBalanceAfter = await getBalance(client, mock_user_1, SUI);

        //             expect(remainingRewardBalance).toBe(0);

        //             const delta = receiverBalanceAfter - receiverBalanceBefore;
        //             expect(delta).toBe(amountToWithdraw);
        //         });
        //     })
    
        //     describe('fail', () => {
        //         it('non-owner caller', async () => {
        //             const amountToWithdraw = await getRemainingRewardBalance(client, vaultObject);

        //             const tx = new Transaction();

        //             tx.moveCall({
        //                 target: `${VAULT_PACKAGE_ID}::vault::withdraw_reward`,
        //                 arguments: [
        //                     tx.sharedObjectRef({
        //                       objectId: vaultObject.objectId,
        //                       initialSharedVersion: vaultObject.version,
        //                       mutable: true,
        //                     }),
        //                     tx.pure.address(admin),
        //                     tx.pure.u64(Number(amountToWithdraw)),
        //                 ],
        //             });

        //             const result = await sendTransaction(client, mock_user_1_keypair, tx);

        //             expect(result.effects?.status.status).toBe('failure');
        //             expect(result.effects?.abortError?.error_code).toBe(ERRORS.ERROR_MUST_BE_OWNER_OR_ADMIN);
        //         });
        //     })
        // })
    })
});