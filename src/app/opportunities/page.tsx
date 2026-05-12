'use client';

import { Briefcase, Search, MapPin, Filter, BookmarkPlus, DollarSign } from 'lucide-react';
import './opportunities.css';

export default function Opportunities() {
  const jobs = [
    {
      id: 1,
      title: "Frontend Developer Intern",
      company: "TechCorp",
      location: "San Francisco, CA (Remote)",
      type: "Internship",
      salary: "$30 - $45 / hr",
      posted: "2 days ago",
      logo: "https://i.pravatar.cc/150?img=25"
    },
    {
      id: 2,
      title: "Junior Full Stack Engineer",
      company: "Innovate AI",
      location: "New York, NY",
      type: "Full-time",
      salary: "$90k - $120k",
      posted: "1 week ago",
      logo: "https://i.pravatar.cc/150?img=33"
    },
    {
      id: 3,
      title: "UI/UX Design Intern",
      company: "Creative Solutions",
      location: "Remote",
      type: "Internship",
      salary: "$25 / hr",
      posted: "3 hours ago",
      logo: "https://i.pravatar.cc/150?img=17"
    }
  ];

  return (
    <div className="container opp-layout">
      {/* Left Sidebar - Filters */}
      <aside className="opp-filters">
        <div className="card filter-card">
          <div className="filter-header">
            <h3>Filters</h3>
            <Filter size={18} />
          </div>
          
          <div className="filter-group">
            <h4>Job Type</h4>
            <label className="checkbox-label">
              <input type="checkbox" /> Full-time
            </label>
            <label className="checkbox-label">
              <input type="checkbox" /> Part-time
            </label>
            <label className="checkbox-label">
              <input type="checkbox" defaultChecked /> Internship
            </label>
            <label className="checkbox-label">
              <input type="checkbox" /> Freelance
            </label>
          </div>

          <div className="filter-group">
            <h4>Location</h4>
            <label className="checkbox-label">
              <input type="checkbox" defaultChecked /> Remote
            </label>
            <label className="checkbox-label">
              <input type="checkbox" /> On-site
            </label>
            <label className="checkbox-label">
              <input type="checkbox" /> Hybrid
            </label>
          </div>

          <button className="btn-primary w-full mt-4">Apply Filters</button>
        </div>
      </aside>

      {/* Main Content - Job Listings */}
      <main className="opp-main">
        <div className="card opp-search-card">
          <div className="search-inputs">
            <div className="search-field">
              <Search size={20} className="icon" />
              <input type="text" placeholder="Search by title, skill, or company" />
            </div>
            <div className="search-field border-left">
              <MapPin size={20} className="icon" />
              <input type="text" placeholder="City, state, or zip code" />
            </div>
            <button className="btn-primary">Search</button>
          </div>
        </div>

        <div className="opp-list">
          <h2 className="opp-list-title">Recommended for you</h2>
          <p className="opp-list-subtitle">Based on your profile and search history</p>

          <div className="job-cards">
            {jobs.map(job => (
              <div key={job.id} className="card job-card animate-fade-in">
                <div className="job-card-header">
                  <img src={job.logo} alt={job.company} className="job-logo" />
                  <div className="job-title-info">
                    <h3>{job.title}</h3>
                    <p className="company-name">{job.company}</p>
                  </div>
                  <button className="save-btn" aria-label="Save job"><BookmarkPlus size={24} /></button>
                </div>
                
                <div className="job-details">
                  <span className="detail-tag"><MapPin size={14} /> {job.location}</span>
                  <span className="detail-tag"><Briefcase size={14} /> {job.type}</span>
                  <span className="detail-tag"><DollarSign size={14} /> {job.salary}</span>
                </div>
                
                <div className="job-footer">
                  <span className="posted-time">{job.posted}</span>
                  <button className="btn-secondary apply-btn">Easy Apply</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
