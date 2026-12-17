import React, { useState } from 'react';
import { SlidersHorizontal, ChevronUp, ChevronDown } from 'lucide-react';
import CategoryFilterExpanded from '../filters/CategoryFilterExpanded';
import PillTabs from './PillTabs';
import './filter-bar.css';
import { uiSounds } from '@/lib/sounds/ui';



const FilterBar = ({ 
    tabs = [
        { id: 'latest', label: 'Latest' },
        { id: 'popular', label: 'Most popular' }
    ],
    defaultActiveTab = 'popular',
    rightElement = (
        <button className="filter-btn">
            <span>Filter</span>
        </button>
    ),
    selectedCategories = [],
    setSelectedCategories = () => {},
    tabVariant = 'pill'
}) => {
    const [activeTab, setActiveTab] = useState(defaultActiveTab);
    const [isExpanded, setIsExpanded] = useState(false);

    return (
        <div className="filter-bar-container">
            <div className="filter-bar-content">
                <div className="filter-tabs">
                    <button 
                        className={`collapse-btn ${isExpanded ? 'active' : ''}`}
                        onClick={() => {
                            const next = !isExpanded;
                            next ? uiSounds.expand() : uiSounds.collapse();
                            setIsExpanded(next);
                        }}
                        title={isExpanded ? "Collapse" : "Expand"}
                    >
                        <ChevronDown size={16} strokeWidth={3} className="arrow-icon" />
                    </button>
                    {tabVariant === 'pill' ? (
                        <PillTabs
                            tabs={tabs}
                            activeTab={activeTab}
                            onTabChange={(tabId) => {
                                if (activeTab !== tabId) uiSounds.select();
                                setActiveTab(tabId);
                                if (!isExpanded) {
                                    uiSounds.expand();
                                    setIsExpanded(true);
                                }
                            }}
                        />
                    ) : (
                        tabs.map(tab => (
                            <button 
                                key={tab.id}
                                className={`filter-tab ${activeTab === tab.id ? 'active' : ''}`}
                                onClick={() => {
                                    if (activeTab !== tab.id) uiSounds.select();
                                    setActiveTab(tab.id);
                                    if (!isExpanded) {
                                        uiSounds.expand();
                                        setIsExpanded(true);
                                    }
                                }}
                            >
                                {tab.label}
                            </button>
                        ))
                    )}
                </div>
                <div className="filter-actions">
                    {rightElement}
                </div>
            </div>
            
            <div className={`filter-categories-wrapper ${isExpanded ? 'expanded' : ''}`}>
                <div className="filter-categories-inner">
                    <CategoryFilterExpanded 
                        activeTab={activeTab} 
                        tabs={tabs} 
                        selectedCategories={selectedCategories}
                        setSelectedCategories={setSelectedCategories}
                    />
                </div>
            </div>
        </div>
    );
};

export default FilterBar;
