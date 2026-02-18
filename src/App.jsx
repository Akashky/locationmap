import React, { useState, useEffect } from 'react';
import MapChart from './components/MapChart';

const App = () => {
  const [config, setConfig] = useState({
    country: 'IN',
    mapType: 'basic',
    theme: 'brand',
    currency: 'INR',
    enableZoom: true,
    exportToCSV: true
  });

  const [sampleData, setSampleData] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  // Simulate data loading
  useEffect(() => {
    setIsLoadingData(true);
    
    // Simulate API delay
    setTimeout(() => {
      const data = [
        { 
          id: 'IN-DL', 
          name: 'Delhi', 
          value: 95000, 
          latitude: 28.7041, 
          longitude: 77.1025,
          description: 'Capital of India'
        },
        { 
          id: 'IN-MH', 
          name: 'Maharashtra', 
          value: 85000, 
          latitude: 19.0760, 
          longitude: 72.8777,
          description: 'Financial and entertainment hub'
        },
        { 
          id: 'IN-KA', 
          name: 'Karnataka', 
          value: 75000, 
          latitude: 12.9716, 
          longitude: 77.5946,
          description: 'IT capital of India'
        },
        { 
          id: 'IN-TN', 
          name: 'Tamil Nadu', 
          value: 65000, 
          latitude: 13.0827, 
          longitude: 80.2707,
          description: 'Gateway to South India'
        },
        { 
          id: 'IN-WB', 
          name: 'West Bengal', 
          value: 72000, 
          latitude: 22.5726, 
          longitude: 88.3639,
          description: 'Cultural capital of India'
        },
        { 
          id: 'IN-RJ', 
          name: 'Rajasthan', 
          value: 58000, 
          latitude: 27.0238, 
          longitude: 74.2179,
          description: 'Land of Maharajas'
        },
        { 
          id: 'IN-UP', 
          name: 'Uttar Pradesh', 
          value: 82000, 
          latitude: 26.8467, 
          longitude: 80.9462,
          description: 'Most populous state'
        },
        { 
          id: 'IN-GJ', 
          name: 'Gujarat', 
          value: 68000, 
          latitude: 22.2587, 
          longitude: 71.1924,
          description: 'Industrial hub'
        }
      ];
      
      setSampleData(data);
      setIsLoadingData(false);
    }, 1000);
  }, [config.country]); // Re-fetch when country changes

  const handleMarkerClick = (marker) => {
    console.log('Marker clicked:', marker);
    alert(`Marker: ${marker.name}\nValue: ${marker.value}`);
  };

  const handleRegionClick = (region) => {
    console.log('Region clicked:', region);
    alert(`Region: ${region.name}\nValue: ${region.value}`);
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1>Advanced Interactive Map Component</h1>
      
      {/* Controls Panel */}
      <div style={{ 
        backgroundColor: '#f8f9fa', 
        padding: '20px', 
        borderRadius: '8px',
        marginBottom: '20px'
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', alignItems: 'center' }}>
          <div>
            <label>Country: </label>
            <select 
              value={config.country}
              onChange={(e) => setConfig({...config, country: e.target.value})}
              style={{ marginLeft: '10px', padding: '5px' }}
            >
              <option value="world">World</option>
              <option value="US">United States</option>
              <option value="GB">United Kingdom</option>
              <option value="IN">India</option>
              <option value="CN">China</option>
              <option value="JP">Japan</option>
              <option value="DE">Germany</option>
            </select>
          </div>
          
          <div>
            <label>Map Type: </label>
            <select 
              value={config.mapType}
              onChange={(e) => setConfig({...config, mapType: e.target.value})}
              style={{ marginLeft: '10px', padding: '5px' }}
            >
              <option value="basic">Basic Map</option>
              <option value="heatmap">Heat Map</option>
              <option value="cluster">Cluster Map</option>
            </select>
          </div>
          
          <div>
            <label>Currency: </label>
            <select 
              value={config.currency}
              onChange={(e) => setConfig({...config, currency: e.target.value})}
              style={{ marginLeft: '10px', padding: '5px' }}
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
          
          <div>
            <label>Theme: </label>
            <select 
              value={config.theme}
              onChange={(e) => setConfig({...config, theme: e.target.value})}
              style={{ marginLeft: '10px', padding: '5px' }}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="brand">Brand</option>
            </select>
          </div>
          
          <div>
            <label>
              <input
                type="checkbox"
                checked={config.enableZoom}
                onChange={(e) => setConfig({...config, enableZoom: e.target.checked})}
                style={{ marginRight: '5px' }}
              />
              Enable Zoom
            </label>
          </div>
          
          <div>
            <label>
              <input
                type="checkbox"
                checked={config.exportToCSV}
                onChange={(e) => setConfig({...config, exportToCSV: e.target.checked})}
                style={{ marginRight: '5px' }}
              />
              Enable CSV Export
            </label>
          </div>
        </div>
      </div>

      {/* Loading indicator for data */}
      {isLoadingData && (
        <div style={{ 
          textAlign: 'center', 
          padding: '20px', 
          backgroundColor: '#e9f7fe', 
          borderRadius: '8px',
          marginBottom: '20px'
        }}>
          Loading data for {config.country}...
        </div>
      )}

      {/* Main Map */}
      <div style={{ 
        border: '1px solid #ddd', 
        borderRadius: '8px', 
        overflow: 'hidden',
        position: 'relative'
      }}>
        <MapChart
          // AC1: Basic props
          country={config.country}
          data={sampleData || []}
          metricField="value"
          
          // AC4: Map type
          mapType={config.mapType}
          
          // Chart Configuration
          currency={config.currency}
          enableZoom={config.enableZoom}
          exportToCSV={config.exportToCSV}
          
          // Chart Styling
          theme={config.theme}
          fontFamily="'Segoe UI', Tahoma, Geneva, Verdana, sans-serif"
          fontSize="14px"
          fontWeight="normal"
          fontColor={config.theme === 'dark' ? '#ffffff' : '#333333'}
          legendPrimaryColor={config.theme === 'dark' ? '#BB86FC' : '#FF5722'}
          legendSecondaryColor={config.theme === 'dark' ? '#03DAC6' : '#4CAF50'}
          cssClass="custom-map-styles"
          
          // Events
          onMarkerClick={handleMarkerClick}
          onRegionClick={handleRegionClick}
          
          // Layout
          width="100%"
          height="600px"
          
          // Advanced
          invalidCoordinatesBehavior="hide"
          autoFitBounds={true}
        />
      </div>

      {/* Instructions */}
      <div style={{ 
        marginTop: '20px', 
        padding: '15px', 
        backgroundColor: '#e9f7fe', 
        borderRadius: '8px',
        fontSize: '14px'
      }}>
        <h3>Indian States - Interactive Map Features:</h3>
        <ul>
          <li><strong>Country:</strong> Displaying interactive map of India with major states</li>
          <li><strong>States Data:</strong> Delhi, Maharashtra, Karnataka, Tamil Nadu, West Bengal</li>
          <li><strong>Pan & Zoom:</strong> Try dragging the map and scrolling to zoom in/out</li>
          <li><strong>Marker Details:</strong> Click markers on cluster map to see state information</li>
          <li><strong>Map Types:</strong> Switch between Basic (shows region polygons), Heatmap (color gradients), and Cluster (markers) modes</li>
          <li><strong>Currency:</strong> Default INR (₹), switch to USD, EUR, or GBP</li>
          <li><strong>Loading States:</strong> Data loads automatically when country selection changes</li>
          <li><strong>Export to CSV:</strong> Download state data to CSV format</li>
          <li><strong>Theme Support:</strong> Light, Dark, and Brand themes available</li>
          <li><strong>Auto-fit:</strong> Map automatically adjusts to show all markers and data</li>
        </ul>
      </div>
    </div>
  );
};

export default App;