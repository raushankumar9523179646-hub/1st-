import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/layout/Navbar.jsx';
import ErrorBoundary from './components/ui/ErrorBoundary.jsx';
import ProtectedRoute from './components/ui/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import Profile from './pages/Profile.jsx';
import CreatePost from './pages/CreatePost.jsx';
import CreateStory from './pages/CreateStory.jsx';
import Trending from './pages/Trending.jsx';
import Notifications from './pages/Notifications.jsx';
import PostDetail from './pages/PostDetail.jsx';
import PublicProfile from './pages/PublicProfile.jsx';
import Discover from './pages/Discover.jsx';

function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
       <ErrorBoundary>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/trending" element={<Trending />} />
          <Route path="/discover" element={<Discover />} />
          <Route path="/p/:postId" element={<PostDetail />} />
          <Route path="/u/:userId" element={<PublicProfile />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route
            path="/profile"
            element={(
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/create"
            element={(
              <ProtectedRoute>
                <CreatePost />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/stories/new"
            element={(
              <ProtectedRoute>
                <CreateStory />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/notifications"
            element={(
              <ProtectedRoute>
                <Notifications />
              </ProtectedRoute>
            )}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
       </ErrorBoundary>
      </main>
    </div>
  );
}

export default App;
