import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Navbar from './components/Navbar';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import FarmInput from './pages/FarmInput';
import Sensors from './pages/Sensors';
import Prediction from './pages/Prediction';
import Dispenser from './pages/Dispenser';
import History from './pages/History';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-[#F7F5EC] pb-16 lg:pb-0 pb-safe">
          <Navbar />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/farm-input" element={<FarmInput />} />
            <Route path="/sensors" element={<Sensors />} />
            <Route path="/prediction" element={<Prediction />} />
            <Route path="/dispenser" element={<Dispenser />} />
            <Route path="/history" element={<History />} />
          </Routes>
        </div>
      </BrowserRouter>
    </AppProvider>
  );
}
