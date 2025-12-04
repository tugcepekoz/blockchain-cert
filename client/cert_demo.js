const { ethers } = require("ethers");

// 1) Ganache RPC
const RPC_URL = "http://127.0.0.1:8545";

// 2) Deploy ettiğin kontrat adresi
const CONTRACT_ADDRESS = "0x0e7C87175c46034C8101059F84273A227a689561";

// 3) Gerekli fonksiyonlar için sade ABI
const ABI = [
    "function owner() view returns (address)",
    "function issue(bytes32 id, bytes32 holderHash, string title, string issuer, uint64 expiresAt)",
    "function revoke(bytes32 id)",
    "function verify(bytes32 id, bytes32 holderHash) view returns (bool valid, bool isRevoked, uint64 issuedAt, uint64 expiresAt, string title, string issuer)"
];

async function main() {
    // --- Provider ve signer (Ganache'in 1. hesabı) ---
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const signer = await provider.getSigner(0); // 0. index: ilk hesap
    const signerAddress = await signer.getAddress();
    console.log("🧑‍💻 İşlem yapacak adres (signer):", signerAddress);

    // --- Kontrat nesnesi (signer ile) ---
    const registry = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

    // --- 1) Örnek öğrenci bilgisi ve hash üretimi ---
    const ogrNo = "123456";
    const adSoyad = "Ornek Ogrenci";
    const salt = "gizli-tuz-1"; // rastgele bir şey

    const holderData = `${ogrNo}|${adSoyad}|${salt}`;
    const holderHash = ethers.keccak256(ethers.toUtf8Bytes(holderData));

    console.log("👤 Holder data:", holderData);
    console.log("🔐 Holder hash:", holderHash);

    // --- 2) Sertifika ID'si üretelim (rastgele) ---
    const certId = ethers.keccak256(ethers.toUtf8Bytes("cert-1"));
    console.log("📄 Certificate ID:", certId);

    const title = "Blockchain Dersi Sertifikasi";
    const issuer = "KTUN";
    const expiresAt = 0; // 0 = süresiz

    // --- 3) issue() ile sertifika ver ---
    console.log("\n✅ Sertifika veriliyor (issue)...");
    const txIssue = await registry.issue(certId, holderHash, title, issuer, expiresAt);
    await txIssue.wait();
    console.log("✅ Sertifika verildi. Tx hash:", txIssue.hash);

    // --- 4) verify() ile doğrula ---
    console.log("\n🔎 Sertifika doğrulanıyor (verify)...");
    const result1 = await registry.verify(certId, holderHash);
    console.log("✔ valid:", result1[0]);
    console.log("✔ isRevoked:", result1[1]);
    console.log("✔ issuedAt:", result1[2].toString());
    console.log("✔ expiresAt:", result1[3].toString());
    console.log("✔ title:", result1[4]);
    console.log("✔ issuer:", result1[5]);

    // --- 5) revoke() ile iptal et ---
    console.log("\n⛔ Sertifika iptal ediliyor (revoke)...");
    const txRevoke = await registry.revoke(certId);
    await txRevoke.wait();
    console.log("⛔ Sertifika iptal edildi. Tx hash:", txRevoke.hash);

    // --- 6) Tekrar verify() çağır (artık iptal edilmiş olmalı) ---
    console.log("\n🔎 İptal sonrası tekrar verify()...");
    const result2 = await registry.verify(certId, holderHash);
    console.log("✔ valid:", result2[0]);
    console.log("✔ isRevoked:", result2[1]);
    console.log("✔ issuedAt:", result2[2].toString());
    console.log("✔ expiresAt:", result2[3].toString());
    console.log("✔ title:", result2[4]);
    console.log("✔ issuer:", result2[5]);
}

main().catch(console.error);
