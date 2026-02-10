import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as am4core from '@amcharts/amcharts4/core';
import * as am4maps from '@amcharts/amcharts4/maps';
import am4geodata_data_countries2 from '@amcharts/amcharts4-geodata/data/countries2';
import am4themes_animated from '@amcharts/amcharts4/themes/animated';
import am4themes_dark from '@amcharts/amcharts4/themes/dark';
import { saveAs } from 'file-saver';
import * as Papa from 'papaparse';

// Apply animated theme by default
am4core.useTheme(am4themes_animated);

const MapChart = ({
  // AC1: Basic props
  country = 'world',
  data = [],
  metricField = 'value',
  
  // AC4: Map type
  mapType = 'basic',
  
  // Chart Configuration
  currency = 'INR',
  enableZoom = true,
  exportToCSV = true,
  
  // Chart Styling
  legendPrimaryColor,
  legendSecondaryColor,
  fontFamily,
  fontSize,
  fontWeight,
  fontStyle,
  fontColor,
  theme = 'brand',
  cssClass = '',
  
  // Events
  onMarkerClick,
  onRegionClick,
  
  // Layout
  width = '100%',
  height = '500px',
  
  // Advanced
  invalidCoordinatesBehavior = 'hide', // 'hide' or 'show-error'
  autoFitBounds = true
}) => {
  const chartRef = useRef(null);
  const chart = useRef(null);
  const polygonSeries = useRef(null);
  const imageSeries = useRef(null);
  const heatLegend = useRef(null);
  const popup = useRef(null);
  const [exportData, setExportData] = useState([]);
  const [isDarkTheme, setIsDarkTheme] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mapFeatures, setMapFeatures] = useState([]);

  // Currency formatters
  const currencyFormatters = {
    USD: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }),
    EUR: new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }),
    GBP: new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }),
    INR: new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })
  };

  // Theme configurations
  const themes = {
    light: {
      backgroundColor: '#FFFFFF',
      strokeColor: '#CCCCCC',
      legendPrimary: '#3F51B5',
      legendSecondary: '#2196F3',
      fontColor: '#333333'
    },
    dark: {
      backgroundColor: '#1a1a1a',
      strokeColor: '#444444',
      legendPrimary: '#BB86FC',
      legendSecondary: '#03DAC6',
      fontColor: '#FFFFFF'
    },
    brand: {
      backgroundColor: '#F5F5F5',
      strokeColor: '#DDDDDD',
      legendPrimary: '#FF5722',
      legendSecondary: '#4CAF50',
      fontColor: '#333333'
    }
  };

  // Apply theme
  useEffect(() => {
    if (theme === 'dark') {
      am4core.useTheme(am4themes_dark);
      setIsDarkTheme(true);
    } else {
      am4core.unuseTheme(am4themes_dark);
      setIsDarkTheme(false);
    }
  }, [theme]);

  // Validate coordinates
  const isValidCoordinate = useCallback((lat, lng) => {
    return (
      lat !== null &&
      lat !== undefined &&
      lng !== null &&
      lng !== undefined &&
      !isNaN(lat) &&
      !isNaN(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    );
  }, []);

  // Filter valid data points
  const getValidData = useCallback(() => {
    if (mapType !== 'cluster') return data || [];
    
    const filteredData = (data || []).filter(item => {
      if (item.latitude === undefined || item.longitude === undefined) {
        console.warn(`Marker for ${item.name || item.id} missing coordinates`);
        return invalidCoordinatesBehavior === 'show-error';
      }
      
      if (!isValidCoordinate(item.latitude, item.longitude)) {
        console.error(`Invalid coordinates for ${item.name || item.id}: lat=${item.latitude}, lng=${item.longitude}`);
        return invalidCoordinatesBehavior === 'show-error';
      }
      
      return true;
    });
    
    return filteredData;
  }, [data, mapType, isValidCoordinate, invalidCoordinatesBehavior]);

  // Format value with currency
  const formatValue = useCallback((value) => {
    if (value === undefined || value === null || value === 'N/A') return 'N/A';
    const formatter = currencyFormatters[currency] || currencyFormatters.INR;
    try {
      const numValue = typeof value === 'string' ? parseFloat(value) : value;
      return isNaN(numValue) ? 'N/A' : formatter.format(numValue);
    } catch (error) {
      return 'N/A';
    }
  }, [currency]);

  // Generate heatmap data based on features
  const generateHeatmapData = useCallback((features) => {
    if (!features || !Array.isArray(features)) return [];
    
    // If user provided data, use it
    if (data && data.length > 0) {
      return data;
    }
    
    // Otherwise generate sample data for demonstration
    return features.map((feature, index) => {
      // Extract region name from feature properties
      const properties = feature.properties || {};
      const name = properties.name || feature.id || `Region ${index + 1}`;
      
      // Generate random value for demonstration
      const value = Math.floor(Math.random() * 10000) + 1000;
      
      return {
        id: feature.id,
        name: name,
        [metricField]: value
      };
    });
  }, [data, metricField]);

  // Export to CSV
  const handleExportCSV = useCallback(() => {
    // Get current data for export
    let dataToExport = [];
    
    if (mapType === 'cluster' && imageSeries.current) {
      dataToExport = imageSeries.current.data || [];
    } else if (polygonSeries.current) {
      dataToExport = polygonSeries.current.data || [];
    }
    
    if (!dataToExport || dataToExport.length === 0) {
      alert('No data available to export');
      return;
    }
    
    try {
      const csv = Papa.unparse(dataToExport);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      saveAs(blob, `map-data-${country}-${new Date().toISOString().split('T')[0]}.csv`);
    } catch (error) {
      console.error('Error exporting CSV:', error);
      alert('Error exporting CSV. Please try again.');
    }
  }, [country, mapType]);

  // Create popup
  const createPopup = useCallback((title, content, x, y) => {
    if (!chart.current) return;
    
    try {
      // Remove existing popup
      if (popup.current) {
        popup.current.dispose();
      }
      
      // Create new popup
      popup.current = chart.current.tooltipContainer.createChild(am4core.Popup);
      popup.current.content = `<div style="padding: 10px; max-width: 300px;">
        <strong style="font-size: 14px;">${title || 'Details'}</strong><br/>
        <div style="margin-top: 5px;">${content || 'No information available'}</div>
      </div>`;
      popup.current.background.fill = am4core.color(isDarkTheme ? '#2a2a2a' : '#ffffff');
      popup.current.background.stroke = am4core.color(isDarkTheme ? '#444444' : '#cccccc');
      popup.current.background.strokeWidth = 1;
      popup.current.background.cornerRadius = 4;
      popup.current.show(x, y);
      
      // Close popup when clicking outside
      setTimeout(() => {
        const closePopupHandler = () => {
          if (popup.current) {
            popup.current.hide();
            document.removeEventListener('click', closePopupHandler);
          }
        };
        document.addEventListener('click', closePopupHandler);
      }, 100);
    } catch (error) {
      console.error('Error creating popup:', error);
    }
  }, [isDarkTheme]);

  // Safe data context access
  const getDataContext = useCallback((dataItem) => {
    if (!dataItem) return null;
    try {
      return dataItem.dataContext || null;
    } catch (error) {
      console.error('Error accessing dataContext:', error);
      return null;
    }
  }, []);

  // Initialize chart
  useEffect(() => {
    if (!chartRef.current) return;

    // Dispose previous chart
    if (chart.current) {
      chart.current.dispose();
    }

    setIsLoading(true);
    setError(null);

    try {
      // Create chart instance
      chart.current = am4core.create(chartRef.current, am4maps.MapChart);
      
      // Apply CSS class
      if (cssClass && chart.current.svgContainer && chart.current.svgContainer.htmlElement) {
        chart.current.svgContainer.htmlElement.classList.add(cssClass);
      }

      // Get map data
      let mapData = country && country !== 'world' 
        ? (am4geodata_data_countries2[country] || am4geodata_data_countries2['US'])
        : null;
      
      const currentMap = mapData ? mapData.maps[0] : 'worldLow';
      const countryName = mapData ? mapData.country : 'World';

      // Set chart properties
      chart.current.geodataSource.url = `https://www.amcharts.com/lib/4/geodata/json/${currentMap}.json`;
      chart.current.projection = new am4maps.projections.Mercator();
      
      // Set title if country name exists
      if (countryName) {
        const title = chart.current.titles.create();
        title.text = countryName;
        title.fontSize = fontSize || '18px';
        title.fontWeight = fontWeight || 'bold';
        title.fill = am4core.color(fontColor || themes[theme].fontColor);
        title.marginBottom = 10;
      }

      // Configure zoom (AC2)
      chart.current.chartContainer.wheelable = enableZoom;
      if (enableZoom) {
        chart.current.seriesContainer.resizable = true;
        chart.current.seriesContainer.draggable = true;
        chart.current.maxZoomLevel = 64;
        chart.current.minZoomLevel = 1;
        chart.current.homeZoomLevel = 1;
      }

      // Handle geodata loaded
      chart.current.geodataSource.events.once("parseended", (ev) => {
        try {
          setIsLoading(false);
          const features = ev.target.data.features || [];
          setMapFeatures(features);
          
          // Create map based on type
          switch(mapType) {
            case 'heatmap':
              createHeatMap(features);
              break;
            case 'cluster':
              createClusterMap();
              break;
            case 'basic':
            default:
              createBasicMap(features);
              break;
          }
          
          // Apply auto-fit bounds (AC6)
          if (autoFitBounds && (mapType === 'cluster' || (data && data.length > 0))) {
            setTimeout(() => {
              if (chart.current) {
                chart.current.goHome();
              }
            }, 100);
          }
        } catch (error) {
          console.error('Error in parseended handler:', error);
          setError('Failed to create map. Please try again.');
          setIsLoading(false);
        }
      });

      // Handle errors
      chart.current.geodataSource.events.on("error", (ev) => {
        console.error('Error loading map data:', ev.target.error);
        setError('Failed to load map data. Please check the country code.');
        setIsLoading(false);
      });

    } catch (error) {
      console.error('Error initializing chart:', error);
      setError('Failed to initialize map. Please try again.');
      setIsLoading(false);
    }

    // Cleanup
    return () => {
      if (chart.current) {
        try {
          chart.current.dispose();
        } catch (error) {
          console.error('Error disposing chart:', error);
        }
      }
      if (popup.current) {
        try {
          popup.current.dispose();
        } catch (error) {
          console.error('Error disposing popup:', error);
        }
      }
    };
  }, [country, mapType, theme, enableZoom, autoFitBounds]);

  // Create basic map
  const createBasicMap = (features) => {
    try {
      if (!chart.current) return;
      
      polygonSeries.current = chart.current.series.push(new am4maps.MapPolygonSeries());
      polygonSeries.current.useGeodata = true;
      
      const polygonTemplate = polygonSeries.current.mapPolygons.template;
      
      // Apply styling
      const currentTheme = themes[theme];
      polygonTemplate.fill = am4core.color(legendPrimaryColor || currentTheme.legendPrimary);
      polygonTemplate.stroke = am4core.color(currentTheme.strokeColor);
      polygonTemplate.strokeWidth = 0.5;
      
      // Hover state
      const hoverState = polygonTemplate.states.create('hover');
      hoverState.properties.fill = am4core.color(legendSecondaryColor || currentTheme.legendSecondary);
      
      // Tooltip - Fixed to handle missing data
      polygonTemplate.adapter.add('tooltipText', (text, target) => {
        const dataContext = getDataContext(target.dataItem);
        if (!dataContext) return target.dataItem.id || 'Region';
        
        const regionName = dataContext.name || dataContext.id || 'Region';
        const value = dataContext[metricField] || dataContext.value;
        
        if (value !== undefined && value !== null && value !== 'N/A') {
          return `${regionName}: ${formatValue(value)}`;
        }
        return regionName;
      });
      
      // Click event (AC3)
      polygonTemplate.events.on('hit', (ev) => {
        try {
          const dataContext = getDataContext(ev.target.dataItem);
          if (!dataContext) return;
          
          const regionName = dataContext.name || dataContext.id || 'Unknown Region';
          const value = dataContext[metricField] || dataContext.value;
          const formattedValue = value !== undefined ? formatValue(value) : 'N/A';
          
          const details = {
            name: regionName,
            id: dataContext.id || 'N/A',
            value: formattedValue,
            rawValue: value
          };
          
          if (ev.svgPoint && ev.svgPoint.x !== undefined && ev.svgPoint.y !== undefined) {
            createPopup(
              details.name,
              `Value: ${details.value}`,
              ev.svgPoint.x,
              ev.svgPoint.y
            );
          }
          
          if (onRegionClick) onRegionClick(details);
        } catch (error) {
          console.error('Error handling region click:', error);
        }
      });
      
      // Apply data if provided, otherwise use default data
      let mapData = [];
      if (data && data.length > 0) {
        mapData = data;
      } else if (features && features.length > 0) {
        // Generate default data for visualization
        mapData = features.map((feature, index) => {
          const properties = feature.properties || {};
          return {
            id: feature.id,
            name: properties.name || feature.id || `Region ${index + 1}`,
            value: Math.floor(Math.random() * 5000) + 1000
          };
        });
      }
      
      try {
        polygonSeries.current.data = mapData;
        setExportData(mapData);
      } catch (error) {
        console.error('Error applying data to polygon series:', error);
      }
    } catch (error) {
      console.error('Error creating basic map:', error);
    }
  };

  // Create heatmap
  const createHeatMap = (features) => {
    try {
      if (!chart.current) return;
      
      polygonSeries.current = chart.current.series.push(new am4maps.MapPolygonSeries());
      polygonSeries.current.useGeodata = true;
      
      // Generate or use provided heatmap data
      const heatmapData = generateHeatmapData(features);
      
      // Heat rules
      polygonSeries.current.heatRules.push({
        property: 'fill',
        target: polygonSeries.current.mapPolygons.template,
        min: am4core.color(legendPrimaryColor || themes[theme].legendPrimary).brighten(1),
        max: am4core.color(legendPrimaryColor || themes[theme].legendPrimary).brighten(-0.3),
        dataField: metricField
      });
      
      // Heat legend
      heatLegend.current = chart.current.createChild(am4maps.HeatLegend);
      heatLegend.current.series = polygonSeries.current;
      heatLegend.current.align = 'right';
      heatLegend.current.width = am4core.percent(20);
      heatLegend.current.marginRight = am4core.percent(4);
      heatLegend.current.valign = 'bottom';
      
      // Configure min/max values based on data
      if (heatmapData && heatmapData.length > 0) {
        const values = heatmapData.map(d => {
          const val = d[metricField] || d.value || 0;
          return typeof val === 'string' ? parseFloat(val) || 0 : val;
        }).filter(v => !isNaN(v));
        
        if (values.length > 0) {
          heatLegend.current.minValue = Math.min(...values);
          heatLegend.current.maxValue = Math.max(...values);
        } else {
          heatLegend.current.minValue = 0;
          heatLegend.current.maxValue = 10000;
        }
      } else {
        heatLegend.current.minValue = 0;
        heatLegend.current.maxValue = 10000;
      }
      
      // Legend labels
      const minRange = heatLegend.current.valueAxis.axisRanges.create();
      minRange.value = heatLegend.current.minValue;
      minRange.label.text = 'Low';
      minRange.label.fill = am4core.color(fontColor || themes[theme].fontColor);
      
      const maxRange = heatLegend.current.valueAxis.axisRanges.create();
      maxRange.value = heatLegend.current.maxValue;
      maxRange.label.text = 'High';
      maxRange.label.fill = am4core.color(fontColor || themes[theme].fontColor);
      
      // Hide default labels
      heatLegend.current.valueAxis.renderer.labels.template.adapter.add('text', () => '');
      
      // Configure polygon
      const polygonTemplate = polygonSeries.current.mapPolygons.template;
      
      // Tooltip adapter for heatmap
      polygonTemplate.adapter.add('tooltipText', (text, target) => {
        const dataContext = getDataContext(target.dataItem);
        if (!dataContext) return 'No data';
        
        const regionName = dataContext.name || dataContext.id || 'Region';
        const value = dataContext[metricField] || dataContext.value;
        const formattedValue = formatValue(value);
        
        return `${regionName}: ${formattedValue}`;
      });
      
      polygonTemplate.nonScalingStroke = true;
      polygonTemplate.strokeWidth = 0.5;
      polygonTemplate.stroke = am4core.color(themes[theme].strokeColor);
      
      // Hover state
      const hoverState = polygonTemplate.states.create('hover');
      hoverState.properties.fill = am4core.color(legendSecondaryColor || themes[theme].legendSecondary);
      
      // Click event
      polygonTemplate.events.on('hit', (ev) => {
        try {
          const dataContext = getDataContext(ev.target.dataItem);
          if (!dataContext) return;
          
          const regionName = dataContext.name || dataContext.id || 'Unknown Region';
          const value = dataContext[metricField] || dataContext.value;
          const formattedValue = formatValue(value);
          
          const details = {
            name: regionName,
            id: dataContext.id || 'N/A',
            value: formattedValue,
            metric: value || 0
          };
          
          if (ev.svgPoint && ev.svgPoint.x !== undefined && ev.svgPoint.y !== undefined) {
            createPopup(
              details.name,
              `Metric Value: ${details.value}`,
              ev.svgPoint.x,
              ev.svgPoint.y
            );
          }
          
          if (onRegionClick) onRegionClick(details);
        } catch (error) {
          console.error('Error handling heatmap region click:', error);
        }
      });
      
      // Apply data
      if (heatmapData && heatmapData.length > 0) {
        try {
          polygonSeries.current.data = heatmapData;
          setExportData(heatmapData);
        } catch (error) {
          console.error('Error applying data to heatmap:', error);
        }
      } else {
        // Set empty array for export
        setExportData([]);
      }
    } catch (error) {
      console.error('Error creating heatmap:', error);
    }
  };

  // Create cluster map
  const createClusterMap = () => {
    try {
      if (!chart.current) return;
      
      // Create base map
      polygonSeries.current = chart.current.series.push(new am4maps.MapPolygonSeries());
      polygonSeries.current.useGeodata = true;
      
      const polygonTemplate = polygonSeries.current.mapPolygons.template;
      polygonTemplate.fill = am4core.color(isDarkTheme ? '#2a2a2a' : '#EEEEEE');
      polygonTemplate.stroke = am4core.color(themes[theme].strokeColor);
      polygonTemplate.strokeWidth = 0.5;
      polygonTemplate.tooltipText = '{name}';
      
      // Create image series for markers
      imageSeries.current = chart.current.series.push(new am4maps.MapImageSeries());
      const imageSeriesTemplate = imageSeries.current.mapImages.template;
      imageSeriesTemplate.propertyFields.latitude = 'latitude';
      imageSeriesTemplate.propertyFields.longitude = 'longitude';
      
      // Create marker
      const circle = imageSeriesTemplate.createChild(am4core.Circle);
      circle.radius = 10;
      circle.fill = am4core.color(legendPrimaryColor || themes[theme].legendPrimary);
      circle.stroke = am4core.color(legendSecondaryColor || themes[theme].legendSecondary);
      circle.strokeWidth = 2;
      
      // Size based on metric
      circle.adapter.add('radius', (radius, target) => {
        try {
          const dataContext = getDataContext(target.dataItem);
          if (!dataContext) return 10;
          
          const value = dataContext[metricField] || dataContext.value || 1;
          const numValue = typeof value === 'string' ? parseFloat(value) || 1 : value;
          return Math.min(30, Math.max(5, Math.sqrt(numValue) / 2));
        } catch (error) {
          return 10;
        }
      });
      
      // Color based on metric
      circle.adapter.add('fill', (fill, target) => {
        try {
          const dataContext = getDataContext(target.dataItem);
          if (!dataContext) return am4core.color(legendPrimaryColor || themes[theme].legendPrimary);
          
          const value = dataContext[metricField] || dataContext.value || 0;
          const numValue = typeof value === 'string' ? parseFloat(value) || 0 : value;
          
          const validData = getValidData();
          const values = validData.map(d => {
            const val = d[metricField] || d.value || 0;
            return typeof val === 'string' ? parseFloat(val) || 0 : val;
          });
          
          const min = Math.min(...values);
          const max = Math.max(...values) || 1;
          const ratio = (numValue - min) / (max - min || 1);
          
          const primary = am4core.color(legendPrimaryColor || themes[theme].legendPrimary);
          const secondary = am4core.color(legendSecondaryColor || themes[theme].legendSecondary);
          
          return am4core.color.interpolate(primary.rgb, secondary.rgb, ratio);
        } catch (error) {
          return am4core.color(legendPrimaryColor || themes[theme].legendPrimary);
        }
      });
      
      // Label
      const label = imageSeriesTemplate.createChild(am4core.Label);
      label.adapter.add('text', (text, target) => {
        try {
          const dataContext = getDataContext(target.dataItem);
          if (!dataContext) return '';
          const value = dataContext[metricField] || dataContext.value;
          return value !== undefined ? value.toString() : '';
        } catch (error) {
          return '';
        }
      });
      label.horizontalCenter = 'middle';
      label.verticalCenter = 'middle';
      label.fill = am4core.color('#FFFFFF');
      label.fontSize = fontSize || '10px';
      label.fontWeight = fontWeight || 'normal';
      label.fontFamily = fontFamily || 'Arial';
      
      // Tooltip
      imageSeriesTemplate.adapter.add('tooltipText', (text, target) => {
        try {
          const dataContext = getDataContext(target.dataItem);
          if (!dataContext) return 'No data';
          
          const regionName = dataContext.name || dataContext.id || 'Marker';
          const value = dataContext[metricField] || dataContext.value;
          const formattedValue = formatValue(value);
          const lat = dataContext.latitude;
          const lng = dataContext.longitude;
          
          return `${regionName}\nValue: ${formattedValue}\nLat: ${lat}, Lng: ${lng}`;
        } catch (error) {
          return 'No data';
        }
      });
      
      // Click event (AC3)
      imageSeriesTemplate.events.on('hit', (ev) => {
        try {
          const dataContext = getDataContext(ev.target.dataItem);
          if (!dataContext) return;
          
          const details = {
            name: dataContext.name || dataContext.id || 'Unknown Marker',
            id: dataContext.id || 'N/A',
            value: formatValue(dataContext[metricField] || dataContext.value || 0),
            metric: dataContext[metricField] || dataContext.value || 0,
            latitude: dataContext.latitude,
            longitude: dataContext.longitude
          };
          
          if (ev.svgPoint && ev.svgPoint.x !== undefined && ev.svgPoint.y !== undefined) {
            createPopup(
              details.name,
              `Value: ${details.value}<br/>
               Coordinates: ${details.latitude?.toFixed?.(4) || 'N/A'}, ${details.longitude?.toFixed?.(4) || 'N/A'}<br/>
               ${dataContext.description || ''}`,
              ev.svgPoint.x,
              ev.svgPoint.y
            );
          }
          
          if (onMarkerClick) onMarkerClick(details);
        } catch (error) {
          console.error('Error handling marker click:', error);
        }
      });
      
      // Apply valid data (AC5)
      const validData = getValidData();
      try {
        imageSeries.current.data = validData;
        setExportData(validData);
        
        // Log invalid coordinates
        if (invalidCoordinatesBehavior === 'hide') {
          const invalidCount = (data?.length || 0) - validData.length;
          if (invalidCount > 0) {
            console.warn(`Hid ${invalidCount} markers with invalid coordinates`);
          }
        }
      } catch (error) {
        console.error('Error applying cluster data:', error);
      }
    } catch (error) {
      console.error('Error creating cluster map:', error);
    }
  };

  // Apply font styles
  useEffect(() => {
    if (!chart.current) return;
    
    try {
      const style = {
        fontFamily: fontFamily || 'Arial, sans-serif',
        fontSize: fontSize || '12px',
        fontWeight: fontWeight || 'normal',
        fontStyle: fontStyle || 'normal',
        color: fontColor || themes[theme].fontColor
      };
      
      // Apply to chart title
      if (chart.current.titles.length > 0) {
        chart.current.titles.each((title) => {
          title.fontFamily = style.fontFamily;
          title.fontSize = style.fontSize;
          title.fontWeight = style.fontWeight;
          title.fontStyle = style.fontStyle;
          title.fill = am4core.color(style.color);
        });
      }
      
      // Apply to tooltip
      if (chart.current.tooltip) {
        chart.current.tooltip.fontFamily = style.fontFamily;
        chart.current.tooltip.fontSize = style.fontSize;
        chart.current.tooltip.getFillFromObject = false;
        chart.current.tooltip.background.fill = am4core.color(isDarkTheme ? '#2a2a2a' : '#ffffff');
        chart.current.tooltip.background.stroke = am4core.color(isDarkTheme ? '#444444' : '#cccccc');
        chart.current.tooltip.label.fill = am4core.color(style.color);
      }
      
    } catch (error) {
      console.error('Error applying font styles:', error);
    }
  }, [fontFamily, fontSize, fontWeight, fontStyle, fontColor, theme, isDarkTheme]);

  return (
    <div style={{ position: 'relative', width, height }}>
      {isLoading && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(255, 255, 255, 0.8)',
          zIndex: 10
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ marginBottom: '10px' }}>Loading map...</div>
            <div className="spinner" style={{
              width: '40px',
              height: '40px',
              border: '4px solid #f3f3f3',
              borderTop: '4px solid #3498db',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto'
            }}></div>
          </div>
        </div>
      )}
      
      {error && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: themes[theme].backgroundColor,
          zIndex: 10,
          padding: '20px',
          textAlign: 'center'
        }}>
          <div>
            <div style={{ color: '#e74c3c', marginBottom: '10px', fontSize: '16px' }}>
              Error: {error}
            </div>
            <button 
              onClick={() => window.location.reload()}
              style={{
                padding: '8px 16px',
                backgroundColor: themes[theme].legendPrimary,
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Reload
            </button>
          </div>
        </div>
      )}
      
      <div 
        ref={chartRef} 
        style={{ 
          width: '100%', 
          height: '100%',
          backgroundColor: themes[theme].backgroundColor 
        }} 
      />
      
      {/* Export button now shows when exportToCSV is true, regardless of data */}
      {exportToCSV && (
        <button
          onClick={handleExportCSV}
          style={{
            position: 'absolute',
            top: '10px',
            right: '10px',
            zIndex: 1000,
            padding: '8px 16px',
            backgroundColor: themes[theme].legendPrimary,
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: fontSize || '12px',
            fontFamily: fontFamily || 'Arial, sans-serif',
            opacity: isLoading ? 0.5 : 1,
            pointerEvents: isLoading ? 'none' : 'auto'
          }}
          title="Export to CSV"
          disabled={isLoading}
        >
          Export CSV
        </button>
      )}
      
      {/* CSS for spinner animation */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

// Default props
MapChart.defaultProps = {
  country: 'world',
  data: [],
  metricField: 'value',
  mapType: 'basic',
  currency: 'INR',
  enableZoom: true,
  exportToCSV: true,
  theme: 'brand',
  cssClass: '',
  invalidCoordinatesBehavior: 'hide',
  autoFitBounds: true
};

export default MapChart;