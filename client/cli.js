const { ethers } = require("ethers");

// -------------------------------
// AYARLAR
// -------------------------------
const RPC_URL = "http://127.0.0.1:8545";
const CONTRACT_ADDRESS = "0x0e7C87175c46034C8101059F84273A227a689561";

// Kontratın ihtiyacımız olan fonksiyonları
const ABI = [
    "function owner() view returns (address)",
    "function issue(bytes32 id, bytes32 holderHash, string title, string issuer, uint64 expiresAt)",
    "function revoke(bytes32 id)",
    "function verify(bytes32 id, bytes32 holderHash) view returns (bool valid, bool isRevoked, uint64 issuedAt, uint64 expiresAt, string title, string issuer)"
];

// Holder hash üretmek için sabit bir salt kullanıyoruz
const DEFAULT_SALT = "gizli-tuz-1";

// ogrNo + adSoyad + salt -> holderHash
function makeHolderHash(ogrNo, adSoyad, salt = DEFAULT_SALT) {
    const data = `${ogrNo}|${adSoyad}|${salt}`;
    return ethers.keccak256(ethers.toUtf8Bytes(data));
}

// ogrNo + adSoyad + title + issuer -> certId
function makeCertId(ogrNo, adSoyad, title, issuer) {
    const data = `${ogrNo}|${adSoyad}|${title}|${issuer}`;
    return ethers.keccak256(ethers.toUtf8Bytes(data));
}

async function getRegistryWithSigner() {
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const signer = await provider.getSigner(0); // Ganache'in 1. hesabı
    return new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
}

async function getRegistryReadOnly() {
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    return new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);
}

// -------------------------------
// KOMUT: issue
// -------------------------------
// node cli.js issue 123456 "Ornek Ogrenci" "Blockchain Dersi" "KTUN" 0
async function cmdIssue(args) {
    const [ogrNo, adSoyad, title, issuer, expiresArg] = args;
    if (!ogrNo || !adSoyad || !title || !issuer) {
        console.log("Kullanim:");
        console.log('  node cli.js issue <ogrNo> "<Ad Soyad>" "<Title>" "<Issuer>" [expiresAtUnixOr0]');
        return;
    }

    const expiresAt = expiresArg ? BigInt(expiresArg) : 0n;

    const holderHash = makeHolderHash(ogrNo, adSoyad);
    const certId = makeCertId(ogrNo, adSoyad, title, issuer);

    console.log("🧾 Sertifika veriliyor...");
    console.log("  ogrNo      :", ogrNo);
    console.log("  adSoyad    :", adSoyad);
    console.log("  title      :", title);
    console.log("  issuer     :", issuer);
    console.log("  holderHash :", holderHash);
    console.log("  certId     :", certId);
    console.log("  expiresAt  :", expiresAt.toString());

    const registry = await getRegistryWithSigner();

    const tx = await registry.issue(certId, holderHash, title, issuer, expiresAt);
    await tx.wait();

    console.log("✅ Sertifika verildi.");
    console.log("  Tx hash:", tx.hash);
}

// -------------------------------
// KOMUT: verify
// -------------------------------
// node cli.js verify 123456 "Ornek Ogrenci" "Blockchain Dersi" "KTUN"
async function cmdVerify(args) {
    const [ogrNo, adSoyad, title, issuer] = args;
    if (!ogrNo || !adSoyad || !title || !issuer) {
        console.log("Kullanim:");
        console.log('  node cli.js verify <ogrNo> "<Ad Soyad>" "<Title>" "<Issuer>"');
        return;
    }

    const holderHash = makeHolderHash(ogrNo, adSoyad);
    const certId = makeCertId(ogrNo, adSoyad, title, issuer);

    console.log("🔎 Sertifika dogrulaniyor...");
    console.log("  ogrNo      :", ogrNo);
    console.log("  adSoyad    :", adSoyad);
    console.log("  title      :", title);
    console.log("  issuer     :", issuer);
    console.log("  holderHash :", holderHash);
    console.log("  certId     :", certId);

    const registry = await getRegistryReadOnly();
    const result = await registry.verify(certId, holderHash);

    console.log("\n📌 Sonuc:");
    console.log("  valid    :", result[0]);
    console.log("  revoked  :", result[1]);
    console.log("  issuedAt :", result[2].toString());
    console.log("  expiresAt:", result[3].toString());
    console.log("  title    :", result[4]);
    console.log("  issuer   :", result[5]);
}

// -------------------------------
// KOMUT: revoke
// -------------------------------
// node cli.js revoke 123456 "Ornek Ogrenci" "Blockchain Dersi" "KTUN"
async function cmdRevoke(args) {
    const [ogrNo, adSoyad, title, issuer] = args;
    if (!ogrNo || !adSoyad || !title || !issuer) {
        console.log("Kullanim:");
        console.log('  node cli.js revoke <ogrNo> "<Ad Soyad>" "<Title>" "<Issuer>"');
        return;
    }

    const certId = makeCertId(ogrNo, adSoyad, title, issuer);

    console.log("⛔ Sertifika iptal ediliyor...");
    console.log("  certId :", certId);

    const registry = await getRegistryWithSigner();
    const tx = await registry.revoke(certId);
    await tx.wait();

    console.log("⛔ Sertifika iptal edildi.");
    console.log("  Tx hash:", tx.hash);
}

// -------------------------------
// ANA FONKSİYON: argümanları oku
// -------------------------------
async function main() {
    const args = process.argv.slice(2);
    const command = args[0];

    if (!command) {
        console.log("Komut eksik. Kullanim ornekleri:");
        console.log('  node cli.js issue  123456 "Ornek Ogrenci" "Blockchain Dersi" "KTUN" 0');
        console.log('  node cli.js verify 123456 "Ornek Ogrenci" "Blockchain Dersi" "KTUN"');
        console.log('  node cli.js revoke 123456 "Ornek Ogrenci" "Blockchain Dersi" "KTUN"');
        return;
    }

    const cmdArgs = args.slice(1);

    try {
        if (command === "issue") {
            await cmdIssue(cmdArgs);
        } else if (command === "verify") {
            await cmdVerify(cmdArgs);
        } else if (command === "revoke") {
            await cmdRevoke(cmdArgs);
        } else {
            console.log("Bilinmeyen komut:", command);
            console.log('Kullanilabilir komutlar: issue, verify, revoke');
        }
    } catch (err) {
        console.error("❌ Hata olustu:", err);
    }
}

main();
