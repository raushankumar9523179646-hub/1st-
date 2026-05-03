import React from 'react';
import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import { buildMediaUrl, getInitials } from '../../utils/helpers.js';

export default function StoryRail({ stories, onSelect }) {
  const { isAuthenticated } = useAuth();

  return (
    <section className="glass-panel section-card">
      <div className="section-heading">
        <h3>Stories</h3>
        <span className="muted">24 hour moments</span>
      </div>
      <div className="story-rail">
        {isAuthenticated ? (
          <Link to="/stories/new" className="story-bubble" aria-label="Post a new story">
            <div className="story-avatar story-avatar-add">
              <Plus size={22} />
            </div>
            <span>Your story</span>
          </Link>
        ) : null}

        {stories.map((story, index) => {
          const author = story.authorId || {};

          return (
            <button
              key={story._id}
              type="button"
              className="story-bubble"
              onClick={() => onSelect(index)}
            >
              <div className="story-avatar">
                {author.profilePicture ? <img src={buildMediaUrl(author.profilePicture)} alt={author.name} /> : getInitials(author.name)}
              </div>
              <span>{author.name || 'Story'}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
