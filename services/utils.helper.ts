
import { SuiClient } from "@mysten/sui/client";
import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { Transaction } from "@mysten/sui/transactions";

const readUleb128 = (arr: number[]): { len: number; offset: number } => {
    let offset = 0;
    let len = 0;
    let shift = 0;
    while (true) {
        const byte = arr[offset++];
        len |= (byte & 0x7f) << shift;
        if ((byte & 0x80) === 0) break;
        shift += 7;
    }
    return { len, offset };
}

const toAddress = (arr: number[]): string => {
    return '0x' + Buffer.from(arr).toString('hex');
}

const toNumber = (arr: number[]): number => {
    let value = 0n;
    for (let i = 0; i < arr.length; i++) {
        value += BigInt(arr[i]) << (BigInt(i) * 8n);
    }

    if (value <= BigInt(Number.MAX_SAFE_INTEGER)) {
        return Number(value);
    }
    
    return Number(value);
}

const toVectorAddresses = (arr: number[]): string[] => {
    let offset = 0;
    let len = 0;
    let shift = 0;
    while (true) {
        const byte = arr[offset++];
        len |= (byte & 0x7f) << shift;
        if ((byte & 0x80) === 0) break;
        shift += 7;
    }

    const out: string[] = [];
    for (let i = 0; i < len; i++) {
        const end = offset + 32;
        const chunk = arr.slice(offset, end);
        offset = end;
        const hex = Buffer.from(chunk).toString('hex');
        out.push('0x' + hex);
    }
    return out;
}

const toVectorU8 = (arr: number[]): Uint8Array => {
    const { len, offset } = readUleb128(arr);
    const bytes = arr.slice(offset, offset + len);
    return Uint8Array.from(bytes);
}


const toTypeName = (arr: number[]): string => {
    return "0x" + Buffer.from(arr).toString('utf8').slice(1)
}

const toVectorBool = (encoded: number[]): boolean[] => {
    const { len, offset } = readUleb128(encoded);
    const out: boolean[] = [];
    for (let i = 0; i < len; i++) {
        out.push(encoded[offset + i] === 1);
    }
    return out;
}

const toEventInfo = (arr: [number[], string][]): {
    merkleRoot: Uint8Array;
    receivingType: string;
    sendingType: string;
    isActive: boolean;
    redemptions: boolean[];
} => {
    if (!Array.isArray(arr) || arr.length < 5) {
        throw new Error('Invalid event_info return shape');
    }

    const [merkleRootBytes,] = arr[0] as [number[], string];
    const [receiveTokenBytes,] = arr[1] as [number[], string];
    const [sendingTokenBytes,] = arr[2] as [number[], string];
    const [activeByteArr,] = arr[3] as [number[], string];
    const [redeemVecBytes,] = arr[4] as [number[], string];

    const merkleRoot = toVectorU8(merkleRootBytes);
    // const merkleRootHex = '0x' + Buffer.from(merkleRoot).toString('hex');

    const receivingType = toTypeName(receiveTokenBytes);
    const sendingType = toTypeName(sendingTokenBytes);

    const isActive = (activeByteArr?.[0] ?? 0) === 1;
    const redemptions = toVectorBool(redeemVecBytes);

    return { merkleRoot, receivingType, sendingType, isActive, redemptions };
}

const sendTransaction = async(
    client: SuiClient,
    signer: Ed25519Keypair,
    tx: Transaction,
) => {
    tx.setGasBudget(10_000_000);

    const result = await client.signAndExecuteTransaction({
        signer,
        transaction: tx,
        options: { 
            showEffects: true, 
            showEvents: true, 
            showObjectChanges: true
        },
    });

    await client.waitForTransaction({
        digest: result.digest!,
        options: { showObjectChanges: true },
    });

    return result;
}

const getBalance = async(
    client: SuiClient,
    owner: string,
    coinType: string,
): Promise<number> => {
    const res = await client.getBalance({ owner, coinType });
    return Number(res.totalBalance);
}

export {
    toAddress,
    toNumber,
    toVectorAddresses,
    toEventInfo,
    sendTransaction,
    getBalance
}