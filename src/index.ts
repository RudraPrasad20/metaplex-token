import { Keypair } from "@solana/web3.js";
import bs58 from "bs58";
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { mplCandyMachine } from "@metaplex-foundation/mpl-candy-machine";
import {
  createSignerFromKeypair,
  generateSigner,
  percentAmount,
  signerIdentity,
} from "@metaplex-foundation/umi";
import {
  createAndMint,
  mplTokenMetadata,
  TokenStandard,
} from "@metaplex-foundation/mpl-token-metadata";

export function TokenLaunchpad() {
  const umi = createUmi("").use(mplCandyMachine()); // add your connection endpoint

  const secret = ""; // add your secret key
  const secretKey = bs58.decode(secret);
  const walletSecret = Keypair.fromSecretKey(secretKey);

  async function createToken() {
    const metadata = {
      name: "test",
      symbol: "T",
      uri: "https://google.com",
    };

    let keypair = umi.eddsa.createKeypairFromSecretKey(
      new Uint8Array(secretKey)
    );

    const signer = createSignerFromKeypair(umi, keypair);

    umi.use(signerIdentity(signer));

    const userWallet = umi.eddsa.createKeypairFromSecretKey(
      new Uint8Array(walletSecret.secretKey)
    );
    const userWalletSigner = createSignerFromKeypair(umi, userWallet);

    const mint = generateSigner(umi);
    umi.use(signerIdentity(userWalletSigner));
    umi.use(mplTokenMetadata());

    try {
      await createAndMint(umi, {
        mint,
        authority: umi.identity,
        name: metadata.name,
        symbol: metadata.symbol,
        uri: metadata.uri,
        sellerFeeBasisPoints: percentAmount(0),
        decimals: 8,
        amount: 1000000_00000000,
        tokenOwner: userWallet.publicKey,
        tokenStandard: TokenStandard.Fungible,
      }).sendAndConfirm(umi);

      console.log(
        "Successfully minted 1 million tokens. token id: ", mint.publicKey)
    } catch (err) {
      console.error("Error minting tokens:", err);
    }
  }
  createToken();
}
TokenLaunchpad();
