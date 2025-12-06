import React, { useState, useEffect, useMemo } from 'react';
import { Search, Heart, X, ChevronLeft, ChevronRight, Filter, Loader2 } from 'lucide-react';
import './App.css';

const ITEMS_PER_PAGE = 20;
const API_BASE = 'https://pokeapi.co/api/v2';

const POKEMON_TYPES = [
  { name: 'normal', color: '#A8A878' },
  { name: 'fire', color: '#F08030' },
  { name: 'water', color: '#6890F0' },
  { name: 'electric', color: '#F8D030' },
  { name: 'grass', color: '#78C850' },
  { name: 'ice', color: '#98D8D8' },
  { name: 'fighting', color: '#C03028' },
  { name: 'poison', color: '#A040A0' },
  { name: 'ground', color: '#E0C068' },
  { name: 'flying', color: '#A890F0' },
  { name: 'psychic', color: '#F85888' },
  { name: 'bug', color: '#A8B820' },
  { name: 'rock', color: '#B8A038' },
  { name: 'ghost', color: '#705898' },
  { name: 'dragon', color: '#7038F8' },
  { name: 'dark', color: '#705848' },
  { name: 'steel', color: '#B8B8D0' },
  { name: 'fairy', color: '#EE99AC' }
];

function App() {
  const [pokemon, setPokemon] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [favorites, setFavorites] = useState([]);
  const [selectedPokemon, setSelectedPokemon] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('pokemonFavorites');
    if (stored) {
      try {
        setFavorites(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to parse favorites:', e);
      }
    }
  }, []);

  useEffect(() => {
    const fetchPokemon = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await fetch(`${API_BASE}/pokemon?limit=151`);
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        const batchSize = 20;
        const details = [];
        
        for (let i = 0; i < data.results.length; i += batchSize) {
          const batch = data.results.slice(i, i + batchSize);
          const batchPromises = batch.map(p => 
            fetch(p.url).then(r => {
              if (!r.ok) throw new Error(`Failed to fetch ${p.name}`);
              return r.json();
            })
          );
          
          const batchResults = await Promise.all(batchPromises);
          details.push(...batchResults);
          
          if (i + batchSize < data.results.length) {
            await new Promise(resolve => setTimeout(resolve, 100));
          }
        }
        
        setPokemon(details);
        setLoading(false);
      } catch (err) {
        console.error('Fetch error:', err);
        setError('Failed to fetch Pokémon. Please check your internet connection and try again.');
        setLoading(false);
      }
    };

    fetchPokemon();
  }, []);

  const toggleFavorite = (id) => {
    const newFavorites = favorites.includes(id)
      ? favorites.filter(fav => fav !== id)
      : [...favorites, id];
    
    setFavorites(newFavorites);
    localStorage.setItem('pokemonFavorites', JSON.stringify(newFavorites));
  };

  const toggleTypeFilter = (type) => {
    setSelectedTypes(prev =>
      prev.includes(type)
        ? prev.filter(t => t !== type)
        : [...prev, type]
    );
    setCurrentPage(1);
  };

  const filteredPokemon = useMemo(() => {
    let filtered = pokemon;

    if (searchTerm) {
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedTypes.length > 0) {
      filtered = filtered.filter(p =>
        p.types.some(t => selectedTypes.includes(t.type.name))
      );
    }

    return filtered;
  }, [pokemon, searchTerm, selectedTypes]);

  const totalPages = Math.ceil(filteredPokemon.length / ITEMS_PER_PAGE);
  const paginatedPokemon = filteredPokemon.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const viewDetails = async (p) => {
    setSelectedPokemon(p);
    setDetailLoading(true);
    
    try {
      const speciesResponse = await fetch(p.species.url);
      const speciesData = await speciesResponse.json();
      
      setSelectedPokemon({
        ...p,
        description: speciesData.flavor_text_entries
          .find(entry => entry.language.name === 'en')?.flavor_text
          .replace(/\f/g, ' ') || 'No description available.'
      });
    } catch (err) {
      setSelectedPokemon({
        ...p,
        description: 'Failed to load description.'
      });
    }
    
    setDetailLoading(false);
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-content">
          <Loader2 className="loading-spinner" />
          <p className="loading-text">Loading Pokédex...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="loading-screen">
        <div className="error-card">
          <p className="error-text">{error}</p>
          <button onClick={() => window.location.reload()} className="retry-button">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      <div className="main-content">
        <header className="header">
          <h1 className="title">Pokédex Lite</h1>
          <p className="subtitle">Discover and collect your favorite Pokémon!</p>
        </header>

        <div className="search-filter-card">
          <div className="search-filter-row">
            <div className="search-container">
              <Search className="search-icon" />
              <input
                type="text"
                placeholder="Search Pokémon by name..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="search-input"
              />
            </div>

            <button onClick={() => setShowFilters(!showFilters)} className="filter-button">
              <Filter className="filter-icon" />
              <span>Filters {selectedTypes.length > 0 && `(${selectedTypes.length})`}</span>
            </button>
          </div>

          {showFilters && (
            <div className="filter-section">
              <p className="filter-label">Filter by Type:</p>
              <div className="type-buttons">
                {POKEMON_TYPES.map(type => (
                  <button
                    key={type.name}
                    onClick={() => toggleTypeFilter(type.name)}
                    className={`type-button ${selectedTypes.includes(type.name) ? 'active' : ''}`}
                    style={{ backgroundColor: type.color }}
                  >
                    {type.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {selectedTypes.length > 0 && (
            <div className="active-filters">
              <span className="active-filters-label">Active filters:</span>
              {selectedTypes.map(type => (
                <span key={type} className="active-filter-tag">
                  {type}
                  <X
                    className="remove-filter-icon"
                    onClick={() => toggleTypeFilter(type)}
                  />
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="results-count">
          Showing {paginatedPokemon.length} of {filteredPokemon.length} Pokémon
        </div>

        {filteredPokemon.length === 0 ? (
          <div className="no-results">
            <p>No Pokémon found. Try adjusting your filters!</p>
          </div>
        ) : (
          <div className="pokemon-grid">
            {paginatedPokemon.map(p => (
              <div key={p.id} className="pokemon-card" onClick={() => viewDetails(p)}>
                <div className="pokemon-image-container">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(p.id);
                    }}
                    className="favorite-button"
                  >
                    <Heart
                      className={`heart-icon ${favorites.includes(p.id) ? 'favorited' : ''}`}
                    />
                  </button>
                  <img
                    src={p.sprites.other['official-artwork'].front_default || p.sprites.front_default}
                    alt={p.name}
                    className="pokemon-image"
                  />
                </div>
                <div className="pokemon-info">
                  <p className="pokemon-number">#{String(p.id).padStart(3, '0')}</p>
                  <h3 className="pokemon-name">{p.name}</h3>
                  <div className="pokemon-types">
                    {p.types.map(t => {
                      const typeColor = POKEMON_TYPES.find(pt => pt.name === t.type.name)?.color;
                      return (
                        <span
                          key={t.type.name}
                          className="pokemon-type"
                          style={{ backgroundColor: typeColor }}
                        >
                          {t.type.name}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="pagination">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="pagination-button"
            >
              <ChevronLeft className="pagination-icon" />
              Previous
            </button>
            
            <span className="pagination-info">
              Page {currentPage} of {totalPages}
            </span>
            
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="pagination-button"
            >
              Next
              <ChevronRight className="pagination-icon" />
            </button>
          </div>
        )}
      </div>

      {selectedPokemon && (
        <div className="modal-overlay" onClick={() => setSelectedPokemon(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{selectedPokemon.name}</h2>
              <button onClick={() => setSelectedPokemon(null)} className="modal-close">
                <X className="close-icon" />
              </button>
            </div>
            
            <div className="modal-body">
              <div className="detail-layout">
                <div className="detail-image-section">
                  <div className="detail-image-container">
                    <img
                      src={selectedPokemon.sprites.other['official-artwork'].front_default || selectedPokemon.sprites.front_default}
                      alt={selectedPokemon.name}
                      className="detail-image"
                    />
                  </div>
                  <div className="detail-types">
                    {selectedPokemon.types.map(t => {
                      const typeColor = POKEMON_TYPES.find(pt => pt.name === t.type.name)?.color;
                      return (
                        <span
                          key={t.type.name}
                          className="detail-type"
                          style={{ backgroundColor: typeColor }}
                        >
                          {t.type.name}
                        </span>
                      );
                    })}
                  </div>
                </div>
                
                <div className="detail-info-section">
                  <div className="detail-section">
                    <p className="detail-label">Pokédex Number</p>
                    <p className="detail-number">#{String(selectedPokemon.id).padStart(3, '0')}</p>
                  </div>

                  {detailLoading ? (
                    <div className="detail-loading">
                      <Loader2 className="detail-loading-spinner" />
                      <span>Loading description...</span>
                    </div>
                  ) : (
                    <div className="detail-section">
                      <p className="detail-label">Description</p>
                      <p className="detail-description">{selectedPokemon.description}</p>
                    </div>
                  )}

                  <div className="detail-section">
                    <p className="detail-label">Physical Attributes</p>
                    <div className="physical-attributes">
                      <div className="attribute-card">
                        <p className="attribute-label">Height</p>
                        <p className="attribute-value">{selectedPokemon.height / 10}m</p>
                      </div>
                      <div className="attribute-card">
                        <p className="attribute-label">Weight</p>
                        <p className="attribute-value">{selectedPokemon.weight / 10}kg</p>
                      </div>
                    </div>
                  </div>

                  <div className="detail-section">
                    <p className="detail-label">Base Stats</p>
                    {selectedPokemon.stats.map(stat => (
                      <div key={stat.stat.name} className="stat-row">
                        <div className="stat-info">
                          <span className="stat-name">{stat.stat.name.replace('-', ' ')}</span>
                          <span className="stat-value">{stat.base_stat}</span>
                        </div>
                        <div className="stat-bar-container">
                          <div
                            className="stat-bar"
                            style={{ width: `${(stat.base_stat / 255) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="detail-section">
                    <p className="detail-label">Abilities</p>
                    <div className="abilities">
                      {selectedPokemon.abilities.map(ability => (
                        <span key={ability.ability.name} className="ability-tag">
                          {ability.ability.name.replace('-', ' ')}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;