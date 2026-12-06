import { Navigate, Route, Routes } from 'react-router-dom';

import Dashboard from '../pages/dashboard/Dashboard';
import Settings from '../pages/settings/Settings';
// import About from '../pages/about/About';
import IdCard from '../pages/ocr/IdCard';
import Passport from '../pages/ocr/Passport';
import FaceCompare from '../pages/face/FaceCompare';
import Users from '../pages/users/Index';

import NotFound from '../pages/errors/NotFound';

interface Props {
    user: { id: number | null; role: 'user' | 'admin' } | null;
    api: (path: string, init?: RequestInit) => Promise<any>;
}

export default function AppRoutes({ user, api }: Props) {
    const isAdmin = user?.role === 'admin';
    return (
        <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route
                path="/users"
                element={
                    isAdmin
                        ? <Users api={api} currentUserId={user?.id ?? null} />
                        : <Navigate to="/dashboard" replace />
                }
            />

            <Route path="/settings" element={<Settings />} />

            {/* <Route path="/about" element={<About />} /> */}

            <Route path="/id-card" element={<IdCard />} />
            <Route path="/passport" element={<Passport />} />
            <Route path="/face-compare" element={<FaceCompare />} />

            {/* Anything not matched above shows "Page not found" */}
            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}