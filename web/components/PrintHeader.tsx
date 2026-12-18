interface PrintHeaderProps {
  judul: string;
  sumber: string;
  versiData: string;
  versiMetodologi: string;
}

/**
 * Kop yang hanya muncul saat dicetak / disimpan sebagai PDF, supaya
 * hasil cetak tetap memuat sumber, tanggal data, dan catatan "bukan tuduhan"
 * walau header dan footer situs disembunyikan.
 */
export function PrintHeader({
  judul,
  sumber,
  versiData,
  versiMetodologi,
}: PrintHeaderProps) {
  return (
    <div className="print-only hidden print:block">
      <p className="print-kicker">
        BacaPagu · Radar Pola Pengadaan · {judul}
      </p>
      <p className="print-note">
        Sumber: {sumber} · Snapshot data {versiData} · Metodologi v
        {versiMetodologi}. Angka hanya menunjukkan pola statistik yang perlu
        dicek dan layak ditanyakan, bukan tuduhan; kemungkinan penjelasan lain
        yang wajar selalu ada. Rumus lengkap ada di halaman Metodologi.
      </p>
    </div>
  );
}
