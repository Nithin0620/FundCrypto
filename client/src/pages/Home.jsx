import React, { useState, useEffect, useMemo } from 'react';
import { useStateContext } from '../context';
import DisplayCampaigns from '../components/DisplayCampaign';

const CATEGORIES = ['All', 'Education', 'Medical', 'Technology', 'Community', 'Creative', 'Environment', 'Other'];

const Home = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [campaigns, setCampaigns] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const { address, contract, getCampaigns } = useStateContext();

  useEffect(() => {
    const fetchCampaigns = async () => {
      setIsLoading(true);
      const data = getCampaigns();
      setCampaigns(data);
      setIsLoading(false);
    };

    if (contract) fetchCampaigns();
  }, [address, contract, getCampaigns]);

  const filtered = useMemo(() => {
    let list = campaigns;
    if (activeCategory !== 'All') {
      list = list.filter((c) => c.category === activeCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q)
      );
    }
    return list;
  }, [campaigns, searchQuery, activeCategory]);

  return (
    <div>
      {/* Search bar */}
      <div className="flex flex-row max-w-[458px] py-2 pl-4 pr-2 h-[52px] bg-[#1c1c24] rounded-[100px] mb-6">
        <input
          type="text"
          placeholder="Search campaigns..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex w-full font-epilogue font-normal text-[14px] placeholder:text-[#4b5264] text-white bg-transparent outline-none"
        />
        <div className="w-[72px] h-full rounded-[20px] bg-[#4acd8d] flex justify-center items-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-[15px] h-[15px]" fill="none" viewBox="0 0 24 24" stroke="white">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
          </svg>
        </div>
      </div>

      {/* Category pills */}
      <div className="flex flex-wrap gap-2 mb-6">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-1.5 rounded-full font-epilogue text-[13px] font-medium transition-colors
              ${activeCategory === cat
                ? 'bg-[#1dc071] text-white'
                : 'bg-[#2c2f32] text-[#808191] hover:bg-[#3a3a43]'
              }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <DisplayCampaigns
        title={activeCategory === 'All' ? 'All Campaigns' : `${activeCategory} Campaigns`}
        isLoading={isLoading}
        campaigns={filtered}
      />
    </div>
  );
};

export default Home;
