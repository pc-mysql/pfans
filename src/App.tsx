import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Upload from './pages/Upload';
import VideoDetails from './pages/VideoDetails';
import Profile from './pages/Profile';
import PSpeeches from './pages/PSpeeches';
import Gallery from './pages/Gallery';
import AdminDashboard from './pages/AdminDashboard';
import MatchReview from './pages/MatchReview';
import MatchDetail from './pages/MatchDetail';
import VideoTimeline from './pages/VideoTimeline';
import Users from './pages/Users';
import BilibiliLive from './pages/BilibiliLive';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-[#1a1a2e] text-white">
          <Navbar />
          <main>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/upload" element={<Upload />} />
              <Route path="/video/:id" element={<VideoDetails />} />
              <Route path="/videos" element={<VideoTimeline />} />
              <Route path="/profile/:userId" element={<Profile />} />
              <Route path="/users" element={<Users />} />
              <Route path="/bili-live" element={<BilibiliLive />} />
              <Route path="/p-speeches" element={<PSpeeches />} />
              <Route path="/gallery" element={<Gallery />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/match-review" element={<MatchReview />} />
              <Route path="/match/:id" element={<MatchDetail />} />
              {/* Category routes can reuse Home component with params if implemented */}
              <Route path="/category/:category" element={<Home />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
