import React from 'react';
import {createRoot} from 'react-dom/client';
import AdminConsole from '../app/admin/console';
import '../app/admin/admin.css';
createRoot(document.getElementById('root')!).render(<AdminConsole/>);
