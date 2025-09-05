import {
  createFungible,
  mplTokenMetadata,
} from "@metaplex-foundation/mpl-token-metadata";
import {
  createTokenIfMissing,
  findAssociatedTokenPda,
  getSplAssociatedTokenProgramId,
  mintTokensTo,
  mplToolbox,
} from "@metaplex-foundation/mpl-toolbox";
import {
  generateSigner,
  percentAmount,
  createGenericFile,
  keypairIdentity,
} from "@metaplex-foundation/umi";
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { irysUploader } from "@metaplex-foundation/umi-uploader-irys";
import { base58 } from "@metaplex-foundation/umi/serializers";
import { Keypair } from "@solana/web3.js";
import fs from "fs";
import bs58 from "bs58";

const createAndMintTokens = async () => {
  // add your endpoint
  const umi = createUmi("https://devnet.helius-rpc.com/?api-key=c4637977-2f92-48a8-a7a3-32277d295d5a")
    .use(mplTokenMetadata())
    .use(mplToolbox())
    .use(irysUploader());

  const secret = "4HwjgwegJiWfW5wLKfhM1e4hgxv4NBJRmM6Bb13Saj6bqSErn5eFowR568WvdfZPQJfStsyqEFMdy8NpnY2Pt4hk"; // add your secret key
  const secretKey = bs58.decode(secret);
  const walletSecret = Keypair.fromSecretKey(secretKey);

  const userWallet = umi.eddsa.createKeypairFromSecretKey(
    new Uint8Array(walletSecret.secretKey)
  );
  umi.use(keypairIdentity(userWallet));

  // make sure to add image in the root folder - by creating image.jpg
  const imageFile = fs.readFileSync("./image.jpg");

  const umiImageFile = createGenericFile(imageFile, "image.jpeg", {
    tags: [{ name: "contentType", value: "image/jpeg" }],
  });

  const imageUri = await umi.uploader.upload([umiImageFile]).catch((err) => {
    throw new Error(err);
  });

  console.log(imageUri[0]);

  // This is the metadata which you can see on the metadata tab on the explorer
  const metadata = {
    name: "The META Coin",
    symbol: "MT",
    description: "The Meta Coin is a token created on the Solana blockchain",
    image: imageUri, // Either use variable or paste in string of the uri.
  };

  const metadataUri = await umi.uploader.uploadJson(metadata).catch((err) => {
    throw new Error(err);
  });

  const mintSigner = generateSigner(umi);

  // add multiple fields, it will show up on the front/top of the page of the explorer
  const createMintIx = await createFungible(umi, {
    mint: mintSigner,
    name: "The Meta Coin",
    symbol: "MT",
    uri: metadataUri,
    sellerFeeBasisPoints: percentAmount(0),
    decimals: 9,

  });

  const createTokenIx = createTokenIfMissing(umi, {
    mint: mintSigner.publicKey,
    owner: umi.identity.publicKey,
    ataProgram: getSplAssociatedTokenProgramId(umi),
  });

  const mintTokensIx = mintTokensTo(umi, {
    mint: mintSigner.publicKey,
    token: findAssociatedTokenPda(umi, {
      mint: mintSigner.publicKey,
      owner: umi.identity.publicKey,
    }),
    amount: BigInt(1000),
  });

  // send and confirm
  const tx = await createMintIx
    .add(createTokenIx)
    .add(mintTokensIx)
    .sendAndConfirm(umi);

  // import { base58 } from "@metaplex-foundation/umi/serializers";
  console.log(base58.deserialize(tx.signature)[0]);
  const signature = base58.deserialize(tx.signature)[0];

  console.log("\nTransaction Complete");
  console.log("View Transaction on Solana Explorer");
  console.log(`https://explorer.solana.com/tx/${signature}?cluster=devnet`);
  console.log("View Token on Solana Explorer");
  console.log(
    `https://explorer.solana.com/address/${mintSigner.publicKey}?cluster=devnet`
  );
};

// run the wrapper function
createAndMintTokens();
