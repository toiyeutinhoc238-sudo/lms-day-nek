import StatusPage from "../Compontents/StatusPage";
import { usePageTitle } from "../Helpers/usePageTitle";

function Denied() {
    usePageTitle("Không có quyền truy cập");

    return <StatusPage code="403" title="Không có quyền truy cập" message="Tài khoản của bạn không được xem trang này." />;
}

export default Denied;
