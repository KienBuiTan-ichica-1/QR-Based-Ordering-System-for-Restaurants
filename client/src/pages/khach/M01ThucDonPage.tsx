import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { api, type MonKhach, type TrangThaiVaoBan } from '../../khach/api';
import { useThucDon } from '../../khach/api/use-thuc-don';
import { useGioHang } from '../../khach/gio-hang/gio-hang-context';
import { AnhMon, KhungTrang, NhanTheVi, ThanhDuoi, ThongBao } from '../../khach/thanh-phan/KhungTrang';
import { LOP } from '../../khach/thanh-phan/lop';
import { dinhDangTien } from '../../khach/tien-ich';

/**
 * M01 – THỰC ĐƠN (U001; luật B1, B2, B8)
 *
 * Khách quét QR → vào đây, xem món ngay mà CHƯA cần mã bàn.
 * - Lọc theo danh mục, đổi VI/EN (tải lại thực đơn theo ngôn ngữ).
 * - Món Hết: làm mờ, không bấm Thêm được.
 * - Thanh dưới: số món trong giỏ + tạm tính. Đã vào bàn → M03; chưa vào bàn → M02 nhập mã.
 * - Nút "Gợi ý cho tôi" → M04; nút 💬 trên từng món → M05 hỏi về ĐÚNG món đó (PA2 F5).
 * - QR sai / bàn Ngừng sử dụng → server trả 404 BAN_KHONG_HOP_LE → chỉ hiện thông báo.
 */
export function M01ThucDonPage() {
  const { maQr = '' } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const gioHang = useGioHang();
  const { thucDon, loi, taiLai } = useThucDon();
  const [danhMucChon, setDanhMucChon] = useState<number | null>(null); // null = Tất cả
  const [phien, setPhien] = useState<TrangThaiVaoBan | null>(null);

  // Hỏi server thiết bị này đã vào bàn chưa (để biết nút dưới cùng đi đâu).
  useEffect(() => {
    api.layTrangThaiPhien(maQr).then(setPhien).catch(() => setPhien(null));
  }, [maQr]);

  const banHong = loi === 'BAN_KHONG_HOP_LE';
  const dsMon = thucDon?.mon.filter((m) => danhMucChon === null || m.maDanhMuc === danhMucChon) ?? [];

  return (
    <KhungTrang tieuDe={phien?.tenBan ?? ''} coThanhDuoi={gioHang.tongSoLuong > 0}>
      {banHong ? (
        <ThongBao loai="loi">{t('m01.banKhongHopLe')}</ThongBao>
      ) : (
        <>
          <div className="flex gap-2 px-3 pt-3">
            <Link className={`${LOP.linkPhu} flex-1`} to={`/ban/${maQr}/goi-y`}>
              ✨ {t('m01.goiYAI')}
            </Link>
            {phien?.daVaoBan && (
              <Link className={`${LOP.linkPhu} flex-1`} to={`/ban/${maQr}/don`}>
                🧾 {t('chung.donCuaBan')}
              </Link>
            )}
          </div>

          {loi && (
            <ThongBao loai="loi">
              {t('m01.loiTaiThucDon')}{' '}
              <button className={LOP.lienKet} onClick={taiLai}>
                {t('chung.thuLai')}
              </button>
            </ThongBao>
          )}
          {!thucDon && !loi && <p className="p-6 text-center text-sm text-slate-500">{t('chung.dangTai')}</p>}

          {thucDon && (
            <>
              {/* Thanh danh mục cuộn ngang */}
              <nav className="flex gap-2 overflow-x-auto px-3 py-3">
                <button className={danhMucChon === null ? LOP.chipChon : LOP.chip} onClick={() => setDanhMucChon(null)}>
                  {t('m01.tatCa')}
                </button>
                {thucDon.danhMuc.map((dm) => (
                  <button
                    key={dm.maDanhMuc}
                    className={danhMucChon === dm.maDanhMuc ? LOP.chipChon : LOP.chip}
                    onClick={() => setDanhMucChon(dm.maDanhMuc)}
                  >
                    {dm.ten}
                  </button>
                ))}
              </nav>
              <ul className="flex flex-col gap-3 px-3">
                {dsMon.map((mon) => (
                  <TheMon key={mon.maMon} mon={mon} maQr={maQr} onThem={() => gioHang.them(mon)} />
                ))}
              </ul>
            </>
          )}
        </>
      )}

      {gioHang.tongSoLuong > 0 && !banHong && (
        <ThanhDuoi>
          <button
            className="flex w-full items-center justify-between rounded-lg bg-brand-600 px-4 py-3 text-sm font-medium text-white hover:bg-brand-700"
            onClick={() => navigate(phien?.daVaoBan ? `/ban/${maQr}/gio-hang` : `/ban/${maQr}/nhap-ma`)}
          >
            <span>{t('m01.gioHang', { so: gioHang.tongSoLuong })}</span>
            <strong>
              {dinhDangTien(gioHang.tamTinh)}
              {t('chung.dong')} · {t('m01.goiMon')} →
            </strong>
          </button>
        </ThanhDuoi>
      )}
    </KhungTrang>
  );
}

/** Một thẻ món trong danh sách. */
function TheMon({ mon, maQr, onThem }: { mon: MonKhach; maQr: string; onThem: () => void }) {
  const { t } = useTranslation();
  const het = mon.tinhTrang === 'Het';
  return (
    <li className={`${LOP.the} flex gap-3 ${het ? 'opacity-50' : ''}`}>
      <AnhMon ten={mon.ten} hinhAnh={mon.hinhAnh} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className="font-semibold text-slate-900">{mon.ten}</h3>
        {mon.moTa && <p className="line-clamp-2 text-xs text-slate-500">{mon.moTa}</p>}
        <div className="flex flex-wrap gap-1">
          {mon.theVi.map((v) => (
            <NhanTheVi key={v} ma={v} />
          ))}
          {mon.mucCay > 0 && <NhanTheVi ma="Cay">🌶 {t('m01.mucCay', { muc: mon.mucCay })}</NhanTheVi>}
        </div>
        <div className="mt-1 flex items-center gap-2">
          <strong className="flex-1 text-sm text-slate-900">
            {dinhDangTien(mon.gia)}
            {t('chung.dong')}
          </strong>
          <Link
            to={`/ban/${maQr}/hoi-dap/${mon.maMon}`}
            aria-label={t('m01.hoiAIMon', { ten: mon.ten })}
            title={t('m01.hoiAIMon', { ten: mon.ten })}
            className="rounded-lg border border-slate-300 px-2 py-1 text-sm hover:bg-slate-50"
          >
            💬
          </Link>
          {het ? (
            <span className="text-xs font-semibold text-red-600">{t('m01.daHet')}</span>
          ) : (
            <Button size="sm" onClick={onThem}>
              + {t('m01.them')}
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}
