const { ethers } = require("ethers");

// -------------------------------
// 1) Ganache RPC URL
// -------------------------------
const RPC_URL = "http://127.0.0.1:8545";

// -------------------------------
// 2) Deploy ettiğin kontratın adresi
//    (Senin adresini buraya yazıyoruz)
// -------------------------------
const CONTRACT_ADDRESS = "0x0e7C87175c46034C8101059F84273A227a689561";

// -------------------------------
// 3) CertificateRegistry ABI
//    Hardhat artifacts klasöründen alınmış sadeleşmiş sürüm
// -------------------------------
const ABI = [
    "function owner() view returns (address)"
];

async function main() {
    // Provider (Ganache'a bağlanıyor)
    const provider = new ethers.JsonRpcProvider(RPC_URL);

    // Kontrat nesnesi
    const registry = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);

    // owner() çağrısı
    const owner = await registry.owner();
    console.log("📌 Contract Owner:", owner);
}

main().catch(console.error);
