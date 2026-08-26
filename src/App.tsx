/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Login } from './client/pages/admin/Login';
import { Dashboard } from './client/pages/admin/Dashboard';
import { Overview } from './client/pages/admin/Overview';
import { Participants } from './client/pages/admin/Participants';
import { Checkin } from './client/pages/admin/Checkin';
import { LandingPage } from './client/pages/public/LandingPage';
import { Registration } from './client/pages/public/Registration';
import { Payment } from './client/pages/public/Payment';
import { Success } from './client/pages/public/Success';
import { Ticket } from './client/pages/public/Ticket';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Admin Routes */}
        <Route path="/admin/login" element={<Login />} />
        <Route path="/admin" element={<Dashboard />}>
          <Route index element={<Overview />} />
          <Route path="participantes" element={<Participants />} />
          <Route path="checkin" element={<Checkin />} />
        </Route>
        
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/inscricao" element={<Registration />} />
        <Route path="/pagamento/:id" element={<Payment />} />
        <Route path="/sucesso/:id" element={<Success />} />
        <Route path="/ingresso/:code" element={<Ticket />} />
      </Routes>
    </BrowserRouter>
  );
}
