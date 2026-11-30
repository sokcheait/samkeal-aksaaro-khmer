import { Navigate, Route, Routes } from 'react-router-dom';

import Dashboard from '../pages/dashboard/Dashboard';
import Settings from '../pages/settings/Settings';
// import About from '../pages/about/About';
import IdCard from '../pages/ocr/IdCard';
import Passport from '../pages/ocr/Passport';

import NotFound from '../pages/errors/NotFound';

export default function AppRoutes() {
    return (
        <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />

            <Route path="/settings" element={<Settings />} />

            {/* <Route path="/about" element={<About />} /> */}

            <Route path="/id-card" element={<IdCard />} />
            <Route path="/passport" element={<Passport />} />

            {/* Anything not matched above shows "Page not found" */}
            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}