// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract CertificateRegistry {
    address public owner;

    struct Certificate {
        bytes32 id;           // Sertifika için benzersiz kimlik (UUID gibi)
        bytes32 holderHash;   // (ogrNo + adSoyad + salt) gibi bilgilerin keccak256 özeti
        string  title;        // Sertifika/rozet adı
        string  issuer;       // Kurum/birim adı
        uint64  issuedAt;     // Veriliş tarihi (unix zaman damgası, saniye)
        uint64  expiresAt;    // Bitiş tarihi (0 ise süresiz)
        bool    revoked;      // İptal durumda mı?
    }

    // id → Certificate eşleştirmesi
    mapping(bytes32 => Certificate) public certificates;

    event CertificateIssued(
        bytes32 indexed id,
        bytes32 indexed holderHash,
        string title,
        string issuer,
        uint64 issuedAt,
        uint64 expiresAt
    );

    event CertificateRevoked(
        bytes32 indexed id,
        uint64 revokedAt
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    /// @notice Yeni sertifika olusturur
    /// @param id: Sertifika icin benzersiz kimlik
    /// @param holderHash: Ogrenci bilgileri + salt hash'i
    /// @param title: Sertifika/rozet adi
    /// @param issuer: Veren kurum/birim
    /// @param expiresAt: Gecerlilik bitis tarihi (0 ise sinirsiz)
    function issue(
        bytes32 id,
        bytes32 holderHash,
        string calldata title,
        string calldata issuer,
        uint64 expiresAt
    ) external onlyOwner {
        // Daha once bu id ile sertifika verilmemis olmali
        require(certificates[id].issuedAt == 0, "exists");

        certificates[id] = Certificate(
            id,
            holderHash,
            title,
            issuer,
            uint64(block.timestamp),
            expiresAt,
            false
        );

        emit CertificateIssued(
            id,
            holderHash,
            title,
            issuer,
            uint64(block.timestamp),
            expiresAt
        );
    }

    /// @notice Sertifikayi iptal eder
    function revoke(bytes32 id) external onlyOwner {
        Certificate storage c = certificates[id];
        require(c.issuedAt != 0, "not found");
        require(!c.revoked, "already revoked");

        c.revoked = true;

        emit CertificateRevoked(id, uint64(block.timestamp));
    }

    /// @notice Sertifika dogrulama fonksiyonu
    /// @param id: Sertifika kimligi
    /// @param holderHash: Beklenen kisinin hash'i
    
    function verify(bytes32 id, bytes32 holderHash)
        external
        view
        returns (
            bool valid,
            bool isRevoked,
            uint64 issuedAt,
            uint64 expiresAt,
            string memory title,
            string memory issuer
        )
    {
        Certificate memory c = certificates[id];

        // Sertifika hic yoksa
        if (c.issuedAt == 0) {
            return (false, false, 0, 0, "", "");
        }

        // Gecerli sayilmasi icin:
        // - Iptal edilmemis olacak
        // - holderHash ayni olacak
        // - expiresAt = 0 ise sinirsiz, degilse simdiki zamandan buyuk esit olacak
        bool ok = !c.revoked &&
            c.holderHash == holderHash &&
            (c.expiresAt == 0 || c.expiresAt >= block.timestamp);

        return (
            ok,
            c.revoked,
            c.issuedAt,
            c.expiresAt,
            c.title,
            c.issuer
        );
    }
}
