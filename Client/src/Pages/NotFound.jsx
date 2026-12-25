import StatusPage from "../Compontents/StatusPage";
import { usePageTitle } from "../Helpers/usePageTitle";

function NotFound() {
    usePageTitle("Không tìm thấy trang");

    return (
        <StatusPage
            code="404"
            title="Không tìm thấy trang"
            message="Đường dẫn có thể đã thay đổi hoặc không còn tồn tại."
        />
    );
}

export default NotFound;
