import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";

import RequireAuth from "./Compontents/Auth/RequireAuth.jsx";
import PageLoader from "./Compontents/PageLoader.jsx";
import HomePage from "./Pages/HomePage.jsx";

// Loaded on demand, so visitors do not download the admin dashboard and its charts.
const AboutUs = lazy(() => import("./Pages/AboutUs.jsx"));
const Contact = lazy(() => import("./Pages/Contact.jsx"));
const CourseDescripition = lazy(() => import("./Pages/Course/CourseDescription.jsx"));
const CourseList = lazy(() => import("./Pages/Course/CourseList.jsx"));
const CreateCourse = lazy(() => import("./Pages/Course/CreateCourse.jsx"));
const EditCourse = lazy(() => import("./Pages/Course/EditCourse.jsx"));
const Denied = lazy(() => import("./Pages/Denied.jsx"));
const AddCourseLectures = lazy(() => import("./Pages/Deshboard/AddLectures.jsx"));
const AdminDeshboard = lazy(() => import("./Pages/Deshboard/AdminDeshboard.jsx"));
const Displaylectures = lazy(() => import("./Pages/Deshboard/DisplayLectures.jsx"));
const Login = lazy(() => import("./Pages/Login.jsx"));
const NotFound = lazy(() => import("./Pages/NotFound.jsx"));
const ChangePassword = lazy(() => import("./Pages/Password/ChangePassword.jsx"));
const ForgetPassword = lazy(() => import("./Pages/Password/ForgetPassword.jsx"));
const ResetPassword = lazy(() => import("./Pages/Password/ResetPassword.jsx"));
const Signup = lazy(() => import("./Pages/Signup.jsx"));
const EditProfile = lazy(() => import("./Pages/User/EditProfile.jsx"));
const Profile = lazy(() => import("./Pages/User/Profile.jsx"));

function App() {
    return (
        <Suspense fallback={<PageLoader />}>
            <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutUs />} />
                <Route path="/courses" element={<CourseList />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/denied" element={<Denied />} />
                <Route path="/course/description" element={<CourseDescripition />} />

                <Route path="/signup" element={<Signup />} />
                <Route path="/login" element={<Login />} />
                <Route path="/forget-password" element={<ForgetPassword />} />
                <Route path="/reset-password/:resetToken" element={<ResetPassword />} />

                <Route element={<RequireAuth allowedRoles={["ADMIN"]} />}>
                    <Route path="/course/create" element={<CreateCourse />} />
                    <Route path="/course/edit" element={<EditCourse />} />
                    <Route path="/course/addlecture" element={<AddCourseLectures />} />
                    <Route path="/admin/deshboard" element={<AdminDeshboard />} />
                </Route>

                <Route element={<RequireAuth allowedRoles={["ADMIN", "USER"]} />}>
                    <Route path="/user/profile" element={<Profile />} />
                    <Route path="/user/editprofile" element={<EditProfile />} />
                    <Route path="/change-password" element={<ChangePassword />} />
                    <Route path="/course/displaylecture" element={<Displaylectures />} />
                </Route>

                <Route path="*" element={<NotFound />} />
            </Routes>
        </Suspense>
    );
}

export default App;
