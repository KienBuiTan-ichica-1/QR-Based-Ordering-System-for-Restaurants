import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { api, maLoi, type DonCuaBan, type TrangThaiMon } from '../../khach/api';
import { ngonNguHienTai } from '../../khach/i18n';
import { useRealtimePhien } from '../../khach/realtime';
import { ChiBaoKetNoi, KhungTrang, ThanhDuoi, ThongBao } from '../../khach/thanh-phan/KhungTrang';
import { LOP } from '../../khach/thanh-phan/lop';
import { dinhDangTien } from '../../khach/tien-ich';

/**
 * M06 – ĐƠN CỦA BÀN VÀ CHỐT ĐƠN (U005, U010; B-05 + B-07)
 *
 * - Hiện TẤT CẢ đơn của bàn (mọi điện thoại cùng bàn thấy giống nhau).
 * - Trạng thái từng món cập nhật TRỰC TIẾP qua Socket.IO: Chờ → Đang làm → Xong, hoặc Đã huỷ + lý do.
 * - Tạm tính KHÔNG tính món đã huỷ. Nút Gọi thêm (→ M01) và Chốt đơn (có xác nhận) → M07.
 * - Bị thu hồi quyền (thu ngân cấp mã mới / đóng phiên) → về M02 nhập mã.
 * Khi có sự kiện realtime: tải lại cả danh sách (đơn giản, luôn đúng) thay vì tự sửa từng món.
 */
const MAU_TRANG_THAI: Record<TrangThaiMon, string> = {
  Cho: 'bg-slate-100 text-slate-700',
  DangLam: 'bg-amber-100 text-amber-800',
  Xong: 'bg-emerald-100 text-emerald-800',
  Huy: 'bg-red-100 text-red-700',
};

export function M06DonCuaBanPage() {
  const { maQr = '' } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { state } = useLocation() as { state: { maDon?: number } | null }; // M03 gửi kèm khi chuyển sang

  const [duLieu, setDuLieu] = useState<DonCuaBan | null>(null);
  // Lưu MÃ câu dịch (vd 'm06.monHuyMoi'), dịch lúc vẽ → đổi VI/EN thì thông báo cũng đổi theo.
  const [thongBao, setThongBao] = useState<string | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const [dangChot, setDangChot] = useState(false);
  const [hoiChot, setHoiChot] = useState(false);
  // Thu ngân xác nhận → server phát hoa_don:cap_nhat rồi NGAY SAU ĐÓ phien:thu_hoi (PA3 6.4).
  // Cờ này để khi đã chuyển sang lời cảm ơn thì bỏ qua phien:thu_hoi, không đẩy khách về M02.
  const daThanhToan = useRef(false);

  const veNhapMa = useCallback(
    () => navigate(`/ban/${maQr}/nhap-ma`, { replace: true, state: { biThuHoi: true } }),
    [maQr, navigate],
  );

  const taiLai = useCallback(() => {
    api
      .layDonCuaBan(maQr, ngonNguHienTai())
      .then((d) => {
        setDuLieu(d);
        setLoi(null);
      })
      .catch((e: unknown) => {
        if (maLoi(e) === 'PHIEN_KHONG_HOP_LE') return veNhapMa();
        setLoi(maLoi(e) === 'MAT_KET_NOI' ? 'chung.matKetNoi' : 'chung.loiKhac');
      });
    // i18n.language: đổi ngôn ngữ thì tải lại để có tên món đúng ngôn ngữ
  }, [maQr, veNhapMa, i18n.language]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(taiLai, [taiLai]);

  const ketNoi = useRealtimePhien(maQr, {
    'mon:doi_trang_thai': (d) => {
      if (d.trangThai === 'Huy') setThongBao('m06.monHuyMoi');
      taiLai();
    },
    'don:moi': taiLai, // người khác cùng bàn vừa gửi đơn
    'hoa_don:cap_nhat': (d) => {
      if (d.trangThai === 'DaThanhToan' && d.maHoaDon) {
        daThanhToan.current = true;
        navigate(`/ban/${maQr}/thanh-toan/${d.maHoaDon}`, { replace: true });
      } else taiLai(); // vd thu ngân mở lại phiên
    },
    'phien:thu_hoi': () => {
      if (!daThanhToan.current) veNhapMa();
    },
    ketNoiLai: taiLai,
  });

  async function chotDon() {
    setHoiChot(false);
    setDangChot(true);
    try {
      const hoaDon = await api.chotDon(maQr); // PA3: chốt xong trả về hoá đơn vừa tạo
      navigate(`/ban/${maQr}/thanh-toan/${hoaDon.maHoaDon}`);
    } catch (e) {
      const code = maLoi(e);
      if (code === 'PHIEN_KHONG_HOP_LE') return veNhapMa();
      setThongBao(
        code === 'CHUA_CO_MON' ? 'm06.chuaCoMon' : code === 'MAT_KET_NOI' ? 'chung.matKetNoi' : 'chung.loiKhac',
      );
    } finally {
      setDangChot(false);
    }
  }

  const tatCaMon = duLieu?.don.flatMap((d) => d.mon) ?? [];
  const tamTinh = tatCaMon.filter((m) => m.trangThai !== 'Huy').reduce((s, m) => s + m.donGiaLucDat * m.soLuong, 0);
  const daChot = duLieu?.trangThaiPhien === 'DaChot';
  const gio = (iso: string) =>
    new Date(iso).toLocaleTimeString(i18n.language === 'en' ? 'en-GB' : 'vi-VN', { hour: '2-digit', minute: '2-digit' });

  return (
    <KhungTrang
      tieuDe={duLieu ? `${t('m06.tieuDe')} · ${duLieu.tenBan}` : t('m06.tieuDe')}
      quayLaiVe={`/ban/${maQr}`}
      coThanhDuoi
    >
      <ChiBaoKetNoi ketNoi={ketNoi} />
      {state?.maDon && <ThongBao loai="thanhCong">{t('m06.daGui', { maDon: state.maDon })}</ThongBao>}
      {thongBao && <ThongBao loai="loi">{t(thongBao)}</ThongBao>}
      {loi && (
        <ThongBao loai="loi">
          {t(loi)}{' '}
          <button className={LOP.lienKet} onClick={taiLai}>
            {t('chung.thuLai')}
          </button>
        </ThongBao>
      )}
      {!duLieu && !loi && <p className="p-6 text-center text-sm text-slate-500">{t('chung.dangTai')}</p>}
      {duLieu?.don.length === 0 && <p className="p-6 text-center text-sm text-slate-600">{t('m06.chuaCoDon')}</p>}
      {daChot && <ThongBao>{t('m06.daChot')}</ThongBao>}

      {/* Đơn mới nhất ở trên cùng */}
      <div className="flex flex-col gap-3 p-3">
        {[...(duLieu?.don ?? [])].reverse().map((don) => (
          <section key={don.maDon} className={LOP.the}>
            <h2 className="mb-2 text-sm font-semibold text-slate-700">
              {t('m06.don', { maDon: don.maDon, gio: gio(don.thoiGianGui) })}
            </h2>
            <ul className="divide-y divide-slate-100">
              {don.mon.map((m) => (
                <li key={m.maMtd} className={`py-2 ${m.trangThai === 'Huy' ? 'text-slate-400' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <span className={`text-sm ${m.trangThai === 'Huy' ? 'line-through' : ''}`}>
                      <strong>{m.soLuong}×</strong> {m.ten}
                    </span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${MAU_TRANG_THAI[m.trangThai]}`}>
                      {t(`trangThaiMon.${m.trangThai}`)}
                    </span>
                  </div>
                  {m.ghiChu && <p className="text-xs italic text-slate-500">“{m.ghiChu}”</p>}
                  {m.trangThai === 'Huy' && m.lyDoHuy && (
                    <p className="text-xs text-red-600">{t('m06.lyDoHuy', { lyDo: m.lyDoHuy })}</p>
                  )}
                  <p className={`text-right text-xs ${m.trangThai === 'Huy' ? 'line-through' : 'text-slate-600'}`}>
                    {dinhDangTien(m.donGiaLucDat * m.soLuong)}
                    {t('chung.dong')}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {duLieu && (
        <ThanhDuoi>
          <div className="flex flex-col gap-2">
            <span className="text-sm text-slate-600">
              {t('m06.tamTinh')}:{' '}
              <strong className="text-slate-900">
                {dinhDangTien(tamTinh)}
                {t('chung.dong')}
              </strong>
            </span>
            <div className="flex gap-2">
              {daChot && duLieu.maHoaDon ? (
                <Link className={`${LOP.linkChinh} flex-1`} to={`/ban/${maQr}/thanh-toan/${duLieu.maHoaDon}`}>
                  {t('m06.xemThanhToan')}
                </Link>
              ) : daChot ? (
                <span className={LOP.ghiChuNho}>{t('m06.daChot')}</span>
              ) : (
                <>
                  <Link className={`${LOP.linkPhu} flex-1`} to={`/ban/${maQr}`}>
                    {t('m06.goiThem')}
                  </Link>
                  <Button className="flex-1" disabled={dangChot || tamTinh === 0} onClick={() => setHoiChot(true)}>
                    {dangChot ? t('m06.dangChot') : t('m06.chotDon')}
                  </Button>
                </>
              )}
            </div>
          </div>
        </ThanhDuoi>
      )}

      {/* Hỏi xác nhận trước khi chốt (PA3: "chốt đơn (có xác nhận)") */}
      {/* Modal của nhóm, nút tự viết để có bản dịch (ConfirmModal chỉ có chữ tiếng Việt) */}
      <Modal open={hoiChot} title={t('m06.chotDon')} onClose={() => setHoiChot(false)} maxWidthClass="max-w-sm">
        <p className="text-sm text-slate-600">{t('m06.xacNhanChot')}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setHoiChot(false)}>
            {t('chung.huy')}
          </Button>
          <Button onClick={chotDon}>{t('m06.chotDon')}</Button>
        </div>
      </Modal>
    </KhungTrang>
  );
}
