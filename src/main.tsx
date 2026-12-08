// import React from 'react';
// import ReactDOM from 'react-dom/client';

// import '../resources/css/app.css'
// import 'flag-icons/css/flag-icons.min.css';

// import App from './App';

// ReactDOM.createRoot(
//     document.getElementById('root')!
// ).render(
//     <React.StrictMode>
//         <App />
//     </React.StrictMode>
// );

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';

import '../resources/css/app.css'
import 'flag-icons/css/flag-icons.min.css';

const BASE = '/react-tsx';
const { pathname } = window.location;
const basename = pathname === BASE || pathname.startsWith(`${BASE}/`) ? BASE : '/';

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <BrowserRouter basename={basename}>
            <App />
        </BrowserRouter>
    </StrictMode>
);