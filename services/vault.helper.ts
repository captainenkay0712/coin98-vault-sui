import { SuiClient } from '@mysten/sui/client';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { requestSuiFromFaucetV2 } from '@mysten/sui/faucet';
import { Transaction } from '@mysten/sui/transactions';
import { VAULT_PACKAGE_ID, TREASURY_CAP_A_ID, TREASURY_CAP_B_ID } from "./vault.constants";
import { toAddress, toNumber, toVectorAddresses, toEventInfo, sendTransaction } from "./utils.helper";

let keypair: Ed25519Keypair = Ed25519Keypair.generate();
let sender: string = keypair.getPublicKey().toSuiAddress();

const getOwner = async(
    client: SuiClient, 
    object: any,
    target: string = `${VAULT_PACKAGE_ID}::factory::owner`, 
): Promise<string> => {
    const tx = new Transaction();
    
    tx.moveCall({
        target,
        arguments: [
            tx.sharedObjectRef({
                objectId: object?.objectId,
                initialSharedVersion: object?.version,
                mutable: false,
            }),
        ],
    });

    tx.setGasBudget(10_000_000);

    const inspect = await client.devInspectTransactionBlock({
        sender,
        transactionBlock: tx,
    });

    const [bytes, _] = inspect.results?.[0].returnValues?.[0] as [number[], string];
    return toAddress(bytes);
}

const getPendingOwner = async(
    client: SuiClient, 
    object: any,
    target: string = `${VAULT_PACKAGE_ID}::factory::pending_owner`, 
): Promise<string> => {
    const tx = new Transaction();
    
    tx.moveCall({
        target,
        arguments: [
            tx.sharedObjectRef({
                objectId: object?.objectId,
                initialSharedVersion: object?.version,
                mutable: false,
            }),
        ],
    });

    tx.setGasBudget(10_000_000);

    const inspect = await client.devInspectTransactionBlock({
        sender,
        transactionBlock: tx,
    });

    const [bytes, _] = inspect.results?.[0].returnValues?.[0] as [number[], string];
    return toAddress(bytes);
}

const getFee = async(
    client: SuiClient, 
    mainObject: any, 
    feesObject: any,
    target: string = `${VAULT_PACKAGE_ID}::factory::fee`, 
): Promise<number> => {
    const tx = new Transaction();
    
    tx.moveCall({
        target,
        arguments: [
            tx.sharedObjectRef({
                objectId: mainObject?.objectId,
                initialSharedVersion: mainObject?.version,
                mutable: false,
            }),
            tx.sharedObjectRef({
                objectId: feesObject?.objectId,
                initialSharedVersion: feesObject?.version,
                mutable: false,
            }),
        ],
    });

    tx.setGasBudget(10_000_000);

    const inspect = await client.devInspectTransactionBlock({
        sender,
        transactionBlock: tx,
    });


    const [bytes, _] = inspect.results?.[0].returnValues?.[0] as [number[], string];
    return toNumber(bytes);
}

const getOwnerReward = async(
    client: SuiClient, 
    mainObject: any, 
    feesObject: any,
    target: string = `${VAULT_PACKAGE_ID}::factory::owner_reward`, 
): Promise<number> => {
    const tx = new Transaction();
    
    tx.moveCall({
        target,
        arguments: [
            tx.sharedObjectRef({
                objectId: mainObject?.objectId,
                initialSharedVersion: mainObject?.version,
                mutable: false,
            }),
            tx.sharedObjectRef({
                objectId: feesObject?.objectId,
                initialSharedVersion: feesObject?.version,
                mutable: false,
            }),
        ],
    });

    tx.setGasBudget(10_000_000);

    const inspect = await client.devInspectTransactionBlock({
        sender,
        transactionBlock: tx,
    });

    const [bytes, _] = inspect.results?.[0].returnValues?.[0] as [number[], string];
    return toNumber(bytes);
}

const getVaults = async(
    client: SuiClient, 
    factoryObject: any,
    target: string = `${VAULT_PACKAGE_ID}::factory::vaults`, 
): Promise<string[]> => {
    const tx = new Transaction();
    
    tx.moveCall({
        target,
        arguments: [
            tx.sharedObjectRef({
                objectId: factoryObject?.objectId,
                initialSharedVersion: factoryObject?.version,
                mutable: false,
            }),
        ],
    });

    tx.setGasBudget(10_000_000);

    const inspect = await client.devInspectTransactionBlock({
        sender,
        transactionBlock: tx,
    });

    const [bytes, _] = inspect.results?.[0].returnValues?.[0] as [number[], string];
    return toVectorAddresses(bytes);
}

const getAdmins = async(
    client: SuiClient, 
    vaultObject: any,
    target: string = `${VAULT_PACKAGE_ID}::vault::admins`, 
): Promise<string[]> => {
    const tx = new Transaction();
    
    tx.moveCall({
        target,
        arguments: [
            tx.sharedObjectRef({
                objectId: vaultObject?.objectId,
                initialSharedVersion: vaultObject?.version,
                mutable: false,
            }),
        ],
    });

    tx.setGasBudget(10_000_000);

    const inspect = await client.devInspectTransactionBlock({
        sender,
        transactionBlock: tx,
    });

    const [bytes, _] = inspect.results?.[0].returnValues?.[0] as [number[], string];
    return toVectorAddresses(bytes);
}

const getIsRedeemed = async(
    client: SuiClient, 
    vaultObject: any,
    eventId: number,
    index: number,
    target: string = `${VAULT_PACKAGE_ID}::vault::is_redeemed`, 
): Promise<boolean> => {
    const tx = new Transaction();
    
    tx.moveCall({
        target,
        arguments: [
            tx.sharedObjectRef({
                objectId: vaultObject?.objectId,
                initialSharedVersion: vaultObject?.version,
                mutable: false,
            }),
            tx.pure.u64(eventId),
            tx.pure.u16(index),
        ],
    });

    tx.setGasBudget(10_000_000);

    const inspect = await client.devInspectTransactionBlock({
        sender,
        transactionBlock: tx,
    });

    const [bytes, _] = inspect.results?.[0].returnValues?.[0] as [number[], string];

    return toNumber(bytes) !== 0;
}

const getEventInfo = async(
    client: SuiClient, 
    vaultObject: any,
    eventId: number,
    target: string = `${VAULT_PACKAGE_ID}::vault::event_info`, 
): Promise<{
    merkleRoot: Uint8Array;
    receivingType: string;
    sendingType: string;
    isActive: boolean;
    redemptions: boolean[];
}> => {
    const tx = new Transaction();
    
    tx.moveCall({
        target,
        arguments: [
            tx.sharedObjectRef({
                objectId: vaultObject?.objectId,
                initialSharedVersion: vaultObject?.version,
                mutable: false,
            }),
            tx.pure.u64(eventId),
        ],
    });

    tx.setGasBudget(10_000_000);

    const inspect = await client.devInspectTransactionBlock({
        sender,
        transactionBlock: tx,
    });

    return toEventInfo(inspect.results?.[0].returnValues as any)
}

const mintToken = async(
    client: SuiClient,
    signer: Ed25519Keypair,
    amount: number,
    recipient: string,
    treasuryCapId: string = '0x46cc50f62543e05b7f6d7bd2bd1ba50de0ba202d9a04ae2e7be7914e58cf3579',
    target: string = `${VAULT_PACKAGE_ID}::token_a::mint`) 
: Promise<any> => {
    const tx = new Transaction();

    tx.moveCall({
        target,
        arguments: [
            tx.object(treasuryCapId),
            tx.pure.u64(amount),
            tx.pure.address(recipient)
        ],
    });

    tx.setGasBudget(10_000_000);

    const result = await client.signAndExecuteTransaction({
      signer,
      transaction: tx,
      options: { showEffects: true, showObjectChanges: true },
    });

    await client.waitForTransaction({
        digest: result.digest!,
        options: { showObjectChanges: true },
    });

    return result.objectChanges?.find(
        (change) =>
            change.type === 'created' &&
            change.objectType.startsWith('0x2::coin::Coin<')
    );
}

const createMockAccount = async(
    client: SuiClient,
    capOwnerSigner: Ed25519Keypair,
    recipient: string,
): Promise<{ receivingCoin: any, sendingCoin: any }> => {
    const receivingCoin = await mintToken(
        client,
        capOwnerSigner,
        100_000_000,
        recipient,
        TREASURY_CAP_A_ID,
        `${VAULT_PACKAGE_ID}::token_a::mint`
    );

    const sendingCoin = await mintToken(
        client,
        capOwnerSigner,
        500_000_000,
        recipient,
        TREASURY_CAP_B_ID,
        `${VAULT_PACKAGE_ID}::token_b::mint`
    );

    return {
        receivingCoin,
        sendingCoin
    }
}

const getRemainingRewardBalance = async(
    client: SuiClient,
    vaultObject: any,
    target: string = `${VAULT_PACKAGE_ID}::vault::remaining_reward_balance`,
): Promise<number> => {
    const tx = new Transaction();
    
    tx.moveCall({
        target,
        arguments: [
            tx.sharedObjectRef({
                objectId: vaultObject?.objectId,
                initialSharedVersion: vaultObject?.version,
                mutable: false,
            }),
        ],
    });

    tx.setGasBudget(10_000_000);

    const inspect = await client.devInspectTransactionBlock({
        sender,
        transactionBlock: tx,
    });

    const [bytes, _] = inspect.results?.[0].returnValues?.[0] as [number[], string];
    return toNumber(bytes);
}

const getEventRemainingReceivingBalance = async(
    client: SuiClient,
    vaultObject: any,
    eventId: number,
    target: string = `${VAULT_PACKAGE_ID}::vault::event_remaining_receiving_balance`,
): Promise<number> => {
    const tx = new Transaction();
    
    tx.moveCall({
        target,
        arguments: [
            tx.sharedObjectRef({
                objectId: vaultObject?.objectId,
                initialSharedVersion: vaultObject?.version,
                mutable: false,
            }),
            tx.pure.u64(eventId),
        ],
    });

    tx.setGasBudget(10_000_000);

    const inspect = await client.devInspectTransactionBlock({
        sender,
        transactionBlock: tx,
    });

    const [bytes, _] = inspect.results?.[0].returnValues?.[0] as [number[], string];
    return toNumber(bytes);
}

const getEventRemainingSendingBalance = async(
    client: SuiClient,
    vaultObject: any,
    eventId: number,
    target: string = `${VAULT_PACKAGE_ID}::vault::event_remaining_sending_balance`,
): Promise<number> => {
    const tx = new Transaction();
    
    tx.moveCall({
        target,
        arguments: [
            tx.sharedObjectRef({
                objectId: vaultObject?.objectId,
                initialSharedVersion: vaultObject?.version,
                mutable: false,
            }),
            tx.pure.u64(eventId),
        ],
    });

    tx.setGasBudget(10_000_000);

    const inspect = await client.devInspectTransactionBlock({
        sender,
        transactionBlock: tx,
    });

    const [bytes, _] = inspect.results?.[0].returnValues?.[0] as [number[], string];
    return toNumber(bytes);
}

const getRemainingFeeBalance = async(
    client: SuiClient,
    factoryObject: any,
    feesObject: any,
    target: string = `${VAULT_PACKAGE_ID}::factory::remaining_fee_balance`,
): Promise<number> => {
    const tx = new Transaction();
    
    tx.moveCall({
        target,
        arguments: [
            tx.sharedObjectRef({
                objectId: factoryObject?.objectId,
                initialSharedVersion: factoryObject?.version,
                mutable: false,
            }),
            tx.sharedObjectRef({
                objectId: feesObject?.objectId,
                initialSharedVersion: feesObject?.version,
                mutable: false,
            }),
        ],
    });

    tx.setGasBudget(10_000_000);

    const inspect = await client.devInspectTransactionBlock({
        sender,
        transactionBlock: tx,
    });

    const [bytes, _] = inspect.results?.[0].returnValues?.[0] as [number[], string];
    return toNumber(bytes);
}
  
export {
    getOwner,
    getPendingOwner,
    getFee,
    getOwnerReward,
    getVaults,
    getAdmins,
    getIsRedeemed,
    getEventInfo,
    mintToken,
    createMockAccount,
    getRemainingRewardBalance,
    getEventRemainingReceivingBalance,
    getEventRemainingSendingBalance,
    getRemainingFeeBalance,
}
