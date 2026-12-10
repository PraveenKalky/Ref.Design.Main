import React from 'react';
import { ChevronUp, X } from 'lucide-react';
import './category-filter-expanded.css';

import { FILTER_TABS, CATEGORIES, CATEGORY_COUNTS } from '../../data/categories';
import { CategoryIcon } from './CategoryIcons';

const CategoryFilterExpanded = ({ activeTab, tabs, selectedCategories = [], setSelectedCategories = () => {} }) => {

  const currentTab = tabs ? tabs.find(t => t.id === activeTab) : null;
  const tabLabel = currentTab ? currentTab.label : (activeTab === 'popular' ? 'Popular Categories' : activeTab);
  const items = CATEGORIES[tabLabel] || CATEGORIES['Popular Categories'] || [];

  const toggleItem = (item) => {
    setSelectedCategories(prev =>
      prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item]
    );
  };

  const removeChip = (item) => {
    const el = document.getElementById(`chip-${item}`);
    if (el) {
      el.classList.add('chip-exit');
      setTimeout(() => {
        setSelectedCategories(prev => prev.filter(i => i !== item));
      }, 200);
    } else {
      toggleItem(item);
    }
  };

  return (
    <div className="category-filter-expanded">
      {/* Row 2: Category Tags */}
      <div className="cfe-tags-grid">
        {items.map(cat => (
          <button
            key={cat}
            className={`cfe-tag ${selectedCategories.includes(cat) ? 'selected' : ''}`}
            onClick={() => toggleItem(cat)}
          >
            <CategoryIcon name={cat} />
            {cat}
            <span className="cfe-tag-count">{CATEGORY_COUNTS[cat] || 0}</span>
          </button>
        ))}
      </div>

      {/* Row 3: Active Selection Chips */}
      {selectedCategories.length > 0 && (
        <div className="cfe-chips-container">
          {selectedCategories.map(item => (
            <div key={item} id={`chip-${item}`} className="cfe-chip selected-chip">
              <span>{item}</span>
              <button
                className="cfe-chip-remove"
                onClick={() => removeChip(item)}
                aria-label={`Remove ${item}`}
              >
                <X size={14} strokeWidth={3} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CategoryFilterExpanded;
