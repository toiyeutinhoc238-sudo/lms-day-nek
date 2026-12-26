import { lazy, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router";

import RequireAuth from "./Compontents/Auth/RequireAuth.jsx";
import HomeLayout from "./Layouts/HomeLayout.jsx";
import HomePage from "./Pages/HomePage.jsx";

// Loaded on demand, so visitors do not download pages they never open.
const AboutUs = lazy(() => import("./Pages/AboutUs.jsx"));
const Contact = lazy(() => import("./Pages/Contact.jsx"));
const CourseDescripition = lazy(() => import("./Pages/Course/CourseDescription.jsx"));
const CourseList = lazy(() => import("./Pages/Course/CourseList.jsx"));
const CreateCourse = lazy(() => import("./Pages/Course/CreateCourse.jsx"));
const EditCourse = lazy(() => import("./Pages/Course/EditCourse.jsx"));
const Denied = lazy(() => import("./Pages/Denied.jsx"));
const ClassList = lazy(() => import("./Pages/Deshboard/ClassList.jsx"));
const AddCourseLectures = lazy(() => import("./Pages/Deshboard/AddLectures.jsx"));
const AdminDeshboard = lazy(() => import("./Pages/Deshboard/AdminDeshboard.jsx"));
const Displaylectures = lazy(() => import("./Pages/Deshboard/DisplayLectures.jsx"));
const LectureResults = lazy(() => import("./Pages/Deshboard/LectureResults.jsx"));
const LectureStops = lazy(() => import("./Pages/Deshboard/LectureStops.jsx"));
const Login = lazy(() => import("./Pages/Login.jsx"));
const NotFound = lazy(() => import("./Pages/NotFound.jsx"));
const Privacy = lazy(() => import("./Pages/Privacy.jsx"));
const ChangePassword = lazy(() => import("./Pages/Password/ChangePassword.jsx"));
const ForgetPassword = lazy(() => import("./Pages/Password/ForgetPassword.jsx"));
const ResetPassword = lazy(() => import("./Pages/Password/ResetPassword.jsx"));
const Signup = lazy(() => import("./Pages/Signup.jsx"));
const EditProfile = lazy(() => import("./Pages/User/EditProfile.jsx"));
const Profile = lazy(() => import("./Pages/User/Profile.jsx"));

function ScrollToTop() {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);
    return null;
}

function App() {
    return (
        <>
            <ScrollToTop />
            <Routes>
                <Route element={<HomeLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/about" element={<AboutUs />} />
                    <Route path="/courses" element={<CourseList />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/denied" element={<Denied />} />
                    <Route path="/privacy" element={<Privacy />} />
                    <Route path="/course/description" element={<CourseDescripition />} />

                    <Route path="/signup" element={<Signup />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/forget-password" element={<ForgetPassword />} />
                    <Route path="/reset-password/:resetToken" element={<ResetPassword />} />

                    <Route element={<RequireAuth allowedRoles={["ADMIN"]} />}>
                        <Route path="/course/create" element={<CreateCourse />} />
                        <Route path="/course/edit" element={<EditCourse />} />
                        <Route path="/course/addlecture" element={<AddCourseLectures />} />
                        <Route path="/course/stops" element={<LectureStops />} />
                        <Route path="/course/results" element={<LectureResults />} />
                        <Route path="/course/class" element={<ClassList />} />
                        <Route path="/admin/deshboard" element={<AdminDeshboard />} />
                    </Route>

                    <Route element={<RequireAuth allowedRoles={["ADMIN", "USER"]} />}>
                        <Route path="/user/profile" element={<Profile />} />
                        <Route path="/user/editprofile" element={<EditProfile />} />
                        <Route path="/change-password" element={<ChangePassword />} />
                        <Route path="/course/displaylecture" element={<Displaylectures />} />
                    </Route>

                    <Route path="*" element={<NotFound />} />
                </Route>
            </Routes>
        </>
    );
}

export default App;
