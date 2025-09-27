import React, { useEffect, useRef, useState } from "react";
import Navbar from "../shared/Navbar";
import crimesData from "../../../crimes.json";

const GoogleMaps = () => {
  const mapRef = useRef(null);
  const [userLocation, setUserLocation] = useState(null);
  const [destination, setDestination] = useState("");
  const [destinationCoords, setDestinationCoords] = useState(null);
  const [map, setMap] = useState(null);
  const [userMarker, setUserMarker] = useState(null);
  const [destMarker, setDestMarker] = useState(null);
  const [routes, setRoutes] = useState([]); // State to store routes
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(null); // State for selected route
  const [navigationInstructions, setNavigationInstructions] = useState([]); // State for navigation instructions
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const GOOGLE_MAPS_API_KEY = "AIzaSyDZqbb5LcMNjJsqQr1D2FurLDWpIpdti-4"; // Google Maps API key
  const [crimeData, setCrimeData] = useState([]);
  const [routeSafetyAnalysis, setRouteSafetyAnalysis] = useState([]);
  const [directionsService, setDirectionsService] = useState(null);
  const [directionsRenderer, setDirectionsRenderer] = useState(null);
  const [originalDirectionsResult, setOriginalDirectionsResult] = useState(null);
  const [routeRenderers, setRouteRenderers] = useState([]);
  const [crimeMarkers, setCrimeMarkers] = useState([]);

  

  useEffect(() => {
    // Load Google Maps script
    const googleScript = document.createElement("script");
    googleScript.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places,directions`;
    googleScript.async = true;
    document.body.appendChild(googleScript);
    
    googleScript.onload = () => {
      initGoogleMap();
    };
    
    getCurrentLocation();

    return () => {
      if (document.body.contains(googleScript)) {
        document.body.removeChild(googleScript);
      }
    };
  }, []);


  
  
  // Get current location automatically
  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      setLoading(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation({ lat: latitude, lng: longitude });
          console.log(`User location: ${latitude}, ${longitude}`);
          setLoading(false);
        },
        (error) => {
          console.error("Error getting location:", error);
          setError("Unable to get your location. Please enable location services.");
          setLoading(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000
        }
      );
    } else {
      setError("Geolocation is not supported by this browser.");
    }
  };

  // Geocode destination using Google Maps API
  const geocodeDestination = async (address) => {
    if (!window.google) {
      setError("Google Maps API not loaded");
      return null;
    }

    const geocoder = new window.google.maps.Geocoder();
    
    return new Promise((resolve, reject) => {
      geocoder.geocode({ address }, (results, status) => {
        if (status === 'OK' && results[0]) {
          const location = results[0].geometry.location;
          resolve({
            lat: location.lat(),
            lng: location.lng()
          });
        } else {
          reject(new Error(`Geocoding failed: ${status}`));
        }
      });
    });
  };

  // Analyze route safety based on crime data
  const analyzeRouteSafety = (route, crimeData) => {
    const routePoints = [];
    
    // Extract points along the route
    route.sections.forEach(section => {
      if (section.polyline) {
        const lineString = window.H.geo.LineString.fromFlexiblePolyline(section.polyline);
        const points = lineString.getLatLngAltArray();
        
        for (let i = 0; i < points.length; i += 3) {
          routePoints.push({
            lat: points[i],
            lng: points[i + 1]
          });
        }
      }
    });

    let crimeCount = 0;
    let highCrimeCount = 0;
    const safetyRadius = 0.005; // ~500m radius

    // Check each route point against crime data
    routePoints.forEach(routePoint => {
      crimeData.forEach(crime => {
        if (crime.location && crime.location.latitude && crime.location.longitude) {
          const distance = calculateDistance(
            routePoint.lat, routePoint.lng,
            crime.location.latitude, crime.location.longitude
          );
          
          if (distance <= safetyRadius) {
            crimeCount++;
            
            // Check if it's a high-severity crime
            if (crime.severity === 'High' || crime.severity === 'Critical') {
              highCrimeCount++;
            }
          }
        }
      });
    });

    // Calculate safety score
    const safetyScore = Math.max(0, 100 - (crimeCount * 10) - (highCrimeCount * 20));
    
    let safetyLevel = 'Safe';
    let color = 'green';
    
    if (safetyScore < 30) {
      safetyLevel = 'Dangerous';
      color = 'red';
    } else if (safetyScore < 70) {
      safetyLevel = 'Medium';
      color = 'yellow';
    }

    return {
      safetyScore,
      safetyLevel,
      color,
      crimeCount,
      highCrimeCount
    };
  };

  // Calculate distance between two points
  const calculateDistance = (lat1, lng1, lat2, lng2) => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };
  
  const initGoogleMap = () => {
    if (!window.google) {
      console.error("Google Maps API not loaded");
      return;
    }

    // Initialize Google Map
    const newMap = new window.google.maps.Map(mapRef.current, {
      center: { lat: 19.076, lng: 72.8777 }, // Mumbai coordinates
      zoom: 7,
      mapTypeId: window.google.maps.MapTypeId.ROADMAP,
    });

    setMap(newMap);

    // Initialize Directions Service and Renderer
    const directionsService = new window.google.maps.DirectionsService();
    const directionsRenderer = new window.google.maps.DirectionsRenderer({
      draggable: true,
      suppressMarkers: false,
    });

    setDirectionsService(directionsService);
    setDirectionsRenderer(directionsRenderer);

    // Display crime markers on the map
    addCrimeMarkers(newMap);

    // Get user's current location
    if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setUserLocation({ lat: latitude, lng: longitude });
        console.log(`User location: ${latitude}, ${longitude}`);

        // Add a marker for user location
          const marker = new window.google.maps.Marker({
            position: { lat: latitude, lng: longitude },
            map: newMap,
            title: "Your Location",
            icon: {
              url: "https://maps.google.com/mapfiles/ms/icons/blue-dot.png"
            }
          });
        setUserMarker(marker);

        // Center the map on user's location
        newMap.setCenter({ lat: latitude, lng: longitude });
          newMap.setZoom(12);
      },
      (error) => {
        console.error("Error getting location:", error);
      }
    );
    }

    // Add a test marker first
    const testMarker = new window.google.maps.Marker({
      position: { lat: 19.076, lng: 72.8777 },
      map: newMap,
      title: 'Test Marker - Mumbai',
      icon: {
        url: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png'
      }
    });
    console.log('Test marker added:', testMarker);
  };

  

  // const addStaticMarkers = (map) => {
  //   const staticLocations = [
  //     { lat: 19.1627725, lng: 74.8580243, name: "AHMEDNAGAR" },
  //     { lat: 20.76181225, lng: 77.1921157, name: "AKOLA" },
  //     { lat: 20.9316219, lng: 77.7588455, name: "AMRAVATI CITY" },
  //     { lat: 21.1435696, lng: 78.9633643, name: "AMRAVATI RURAL" },
  //     { lat: 18.9918442, lng: 75.9097840, name: "BEED" },
  //     { lat: 21.1225869, lng: 79.7945090, name: "BHANDARA" },
  //     { lat: 20.5628450, lng: 76.4086986, name: "BULDHANA" },
  //     { lat: 20.0967555, lng: 79.5045475, name: "CHANDRAPUR" },
  //     { lat: 19.8772630, lng: 75.3390241, name: "CHHATRAPATI SAMBHAJINAGAR CITY" },
  //     { lat: 18.1698439, lng: 76.1179632, name: "DHARASHIV" },
  //     { lat: 21.1305215, lng: 74.4900614, name: "DHULE" },
  //     { lat: 19.7590704, lng: 80.1622807, name: "GADCHIROLI" },
  //     { lat: 21.4552280, lng: 80.1962729, name: "GONDIA" },
  //     { lat: 19.5431164, lng: 77.1739432, name: "HINGOLI" },
  //     { lat: 20.8428827, lng: 75.5261246, name: "JALGAON" },
  //     { lat: 19.9188330, lng: 75.8708599, name: "JALNA" },
  //     { lat: 16.7028412, lng: 74.2405329, name: "KOLHAPUR" },
  //     { lat: 18.3515908, lng: 76.7554236, name: "LATUR" },
  //     { lat: 21.1498134, lng: 79.0820556, name: "NAGPUR CITY" },
  //     { lat: 21.1382070, lng: 78.8107311, name: "NAGPUR RURAL" },
  //     { lat: 19.0940088, lng: 77.4831922, name: "NANDED" },
  //     { lat: 21.5141622, lng: 74.5405513, name: "NANDURBAR" },
  //     { lat: 20.0112475, lng: 73.7902364, name: "NASHIK CITY" },
  //     { lat: 20.4344190, lng: 73.5236340, name: "NASHIK RURAL" },
  //     { lat: 19.0308262, lng: 73.0198537, name: "NAVI MUMBAI" },
  //     { lat: 19.7572490, lng: 73.0931199, name: "PALGHAR" },
  //     { lat: 19.2901981, lng: 76.6026443, name: "PARBHANI" },
  //     { lat: 18.6279288, lng: 73.8009829, name: "PIMPRI-CHINCHWAD" },
  //     { lat: 18.5213738, lng: 73.8545071, name: "PUNE CITY" },
  //     { lat: 18.5431042, lng: 73.8222985, name: "PUNE RURAL" },
  //     { lat: 18.4928092, lng: 73.1380710, name: "RAIGAD" },
  //     { lat: 17.2826079, lng: 73.4569787, name: "RATNAGIRI" },
  //     { lat: 16.8502534, lng: 74.5948885, name: "SANGLI" },
  //     { lat: 17.6361289, lng: 74.2982781, name: "SATARA" },
  //     { lat: 16.1357193, lng: 73.6522086, name: "SINDHUDURG" },
  //     { lat: 17.6699734, lng: 75.9008118, name: "SOLAPUR CITY" },
  //     { lat: 19.1761469, lng: 72.9683889, name: "THANE CITY" },
  //     { lat: 20.8256232, lng: 78.6131455, name: "WARDHA" },
  //     { lat: 20.2874178, lng: 77.2369655, name: "WASHIM" },
  //     { lat: 20.3270469, lng: 78.1186870, name: "YAVATMAL" },
  //   ];
    
    
  
  //   // Custom icon for static markers
  //   const customIcon = {
  //     iconUrl: 
  //       'data:image/svg+xml;utf-8,\
  //       <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">\
  //         <circle cx="12" cy="12" r="10" fill="red" />\
  //         <circle cx="12" cy="12" r="5" fill="orange" />\
  //       </svg>',
  //     iconSize: { w: 24, h: 24 },
  //   };
    
  
  //   staticLocations.forEach((location) => {
  //     const icon = new window.H.map.Icon(customIcon.iconUrl, customIcon.iconSize); // Create icon using custom size
  //     const marker = new window.H.map.Marker({ lat: location.lat, lng: location.lng }, { icon }); // Use custom icon
  
  //     marker.setData(location.name);
  //     marker.addEventListener("tap", (evt) => {
  //       alert(`You clicked on: ${evt.target.getData()}`);
  //     });
  //     map.addObject(marker);
  //   });
  // };

  // const addCrimeMarkers = (map) => {
  //   console.log("Adding crime markers. Crime data:", crimeData);
  //   const customIcon = {
  //     iconUrl: 
  //       'data:image/svg+xml;utf-8,\
  //       <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">\
  //         <circle cx="12" cy="12" r="10" fill="blue" />\
  //         <circle cx="12" cy="12" r="5" fill="red" />\
  //       </svg>',
  //     iconSize: { w: 24, h: 24 },
  //   };

  //   crimeData.forEach((crime) => {
  //     const icon = new window.H.map.Icon(customIcon.iconUrl, customIcon.iconSize);
  //     const marker = new window.H.map.Marker(
  //       { lat: crime.location.latitude, lng: crime.location.longitude },
  //       { icon }
  //     );
 
  //     marker.setData(crime);
  //     marker.setData(crime.category);
  //     marker.addEventListener("tap", (evt) => {
  //       alert(`Crime category: ${evt.target.getData()}`);
  //     });
  //     map.addObject(marker);
  //     console.log(`Added marker at ${crime.location.latitude}, ${crime.location.longitude}`); // Log each added marker
  //   });
  // };
  

  const addCrimeMarkers = (map) => {
    console.log('Total crimes in data:', crimesData.length);
    let markerCount = 0;
    
    crimesData.forEach((crime, index) => {
      if (crime.coordinates && crime.coordinates.lat && crime.coordinates.lng) {
        // Add small random offset to prevent markers from stacking
        const offsetLat = crime.coordinates.lat + (Math.random() - 0.5) * 0.01;
        const offsetLng = crime.coordinates.lng + (Math.random() - 0.5) * 0.01;
        
        const marker = new window.google.maps.Marker({
          position: {
            lat: offsetLat,
            lng: offsetLng
          },
          map: map,
          title: `Crime #${crime.srNo} - ${crime.district}`,
          icon: {
            url: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png'
          }
        });

        // Add info window for each marker
        const infoWindow = new window.google.maps.InfoWindow({
          content: `
            <div style="padding: 10px; max-width: 300px;">
              <h3 style="margin: 0 0 10px 0; color: #333;">Crime Report #${crime.srNo}</h3>
              <p style="margin: 5px 0;"><strong>District:</strong> ${crime.district}</p>
              <p style="margin: 5px 0;"><strong>Police Station:</strong> ${crime.policeStation}</p>
              <p style="margin: 5px 0;"><strong>FIR Number:</strong> ${crime.firNoWithYear}</p>
              <p style="margin: 5px 0;"><strong>Date:</strong> ${crime.registrationDate}</p>
              <p style="margin: 5px 0;"><strong>Sections:</strong> ${crime.sections}</p>
              <p style="margin: 5px 0;"><strong>Location:</strong> ${crime.coordinates.lat.toFixed(4)}, ${crime.coordinates.lng.toFixed(4)}</p>
            </div>
          `
        });

        marker.addListener('click', () => {
          infoWindow.open(map, marker);
        });
        
        markerCount++;
      }
    });
    
    console.log('Markers created:', markerCount);
  };

  const addMarkers = (map, crimeData) => {
    // Static locations
    const staticLocations = [
      { lat: 19.1627725, lng: 74.8580243, name: "AHMEDNAGAR" },
      { lat: 20.76181225, lng: 77.1921157, name: "AKOLA" },
      { lat: 20.9316219, lng: 77.7588455, name: "AMRAVATI CITY" },
      { lat: 21.1435696, lng: 78.9633643, name: "AMRAVATI RURAL" },
      { lat: 18.9918442, lng: 75.9097840, name: "BEED" },
      { lat: 21.1225869, lng: 79.7945090, name: "BHANDARA" },
      { lat: 20.5628450, lng: 76.4086986, name: "BULDHANA" },
      { lat: 20.0967555, lng: 79.5045475, name: "CHANDRAPUR" },
      { lat: 19.8772630, lng: 75.3390241, name: "CHHATRAPATI SAMBHAJINAGAR CITY" },
      { lat: 18.1698439, lng: 76.1179632, name: "DHARASHIV" },
      { lat: 21.1305215, lng: 74.4900614, name: "DHULE" },
      { lat: 19.7590704, lng: 80.1622807, name: "GADCHIROLI" },
      { lat: 21.4552280, lng: 80.1962729, name: "GONDIA" },
      { lat: 19.5431164, lng: 77.1739432, name: "HINGOLI" },
      { lat: 20.8428827, lng: 75.5261246, name: "JALGAON" },
      { lat: 19.9188330, lng: 75.8708599, name: "JALNA" },
      { lat: 16.7028412, lng: 74.2405329, name: "KOLHAPUR" },
      { lat: 18.3515908, lng: 76.7554236, name: "LATUR" },
      { lat: 21.1498134, lng: 79.0820556, name: "NAGPUR CITY" },
      { lat: 21.1382070, lng: 78.8107311, name: "NAGPUR RURAL" },
      { lat: 19.0940088, lng: 77.4831922, name: "NANDED" },
      { lat: 21.5141622, lng: 74.5405513, name: "NANDURBAR" },
      { lat: 20.0112475, lng: 73.7902364, name: "NASHIK CITY" },
      { lat: 20.4344190, lng: 73.5236340, name: "NASHIK RURAL" },
      { lat: 19.0308262, lng: 73.0198537, name: "NAVI MUMBAI" },
      { lat: 19.7572490, lng: 73.0931199, name: "PALGHAR" },
      { lat: 19.2901981, lng: 76.6026443, name: "PARBHANI" },
      { lat: 18.6279288, lng: 73.8009829, name: "PIMPRI-CHINCHWAD" },
      { lat: 18.5213738, lng: 73.8545071, name: "PUNE CITY" },
      { lat: 18.5431042, lng: 73.8222985, name: "PUNE RURAL" },
      { lat: 18.4928092, lng: 73.1380710, name: "RAIGAD" },
      { lat: 17.2826079, lng: 73.4569787, name: "RATNAGIRI" },
      { lat: 16.8502534, lng: 74.5948885, name: "SANGLI" },
      { lat: 17.6361289, lng: 74.2982781, name: "SATARA" },
      { lat: 16.1357193, lng: 73.6522086, name: "SINDHUDURG" },
      { lat: 17.6699734, lng: 75.9008118, name: "SOLAPUR CITY" },
      { lat: 19.1761469, lng: 72.9683889, name: "THANE CITY" },
      { lat: 20.8256232, lng: 78.6131455, name: "WARDHA" },
      { lat: 20.2874178, lng: 77.2369655, name: "WASHIM" },
      { lat: 20.3270469, lng: 78.1186870, name: "YAVATMAL" },
    ];
  
    // Custom icon for static markers
    const staticIcon = {
      iconUrl: 
        'data:image/svg+xml;utf-8,\
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">\
          <circle cx="12" cy="12" r="10" fill="red" />\
          <circle cx="12" cy="12" r="5" fill="orange" />\
        </svg>',
      iconSize: { w: 24, h: 24 },
    };
  
    // Adding static markers
    staticLocations.forEach((location) => {
      const icon = new window.H.map.Icon(staticIcon.iconUrl, staticIcon.iconSize);
      const marker = new window.H.map.Marker({ lat: location.lat, lng: location.lng }, { icon });
      marker.setData(location.name);
      marker.addEventListener("tap", (evt) => {
        alert(`You clicked on: ${evt.target.getData()}`);
      });
      map.addObject(marker);
    });
  
    // Custom icon for crime markers
    const crimeIcon = {
      iconUrl: 
        'data:image/svg+xml;utf-8,\
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">\
          <circle cx="12" cy="12" r="10" fill="blue" />\
          <circle cx="12" cy="12" r="5" fill="red" />\
        </svg>',
      iconSize: { w: 24, h: 24 },
    };
  
    // Adding crime markers
    crimeData.forEach((crime) => {
      const icon = new window.H.map.Icon(crimeIcon.iconUrl, crimeIcon.iconSize);
      const marker = new window.H.map.Marker(
        { lat: crime.location.latitude, lng: crime.location.longitude },
        { icon }
      );
  
      marker.setData(crime.category); // Set crime category as data
      marker.addEventListener("tap", (evt) => {
        alert(`Crime category: ${evt.target.getData()}`);
      });
      map.addObject(marker);
      console.log(`Added marker at ${crime.location.latitude}, ${crime.location.longitude}`); // Log each added marker
    });
  };
  


  const calculateAndDisplayRoutes = (origin, destination) => {
    if (!directionsService || !directionsRenderer || !map) {
      console.error("Directions service or map not initialized");
      setError("Map not ready. Please try again.");
      return;
    }

    const request = {
      origin: { lat: origin.lat, lng: origin.lng },
      destination: { lat: destination.lat, lng: destination.lng },
      travelMode: 'DRIVING',
      provideRouteAlternatives: true,
      avoidHighways: false,
      avoidTolls: false
    };

    directionsService.route(request, (result, status) => {
      if (status === 'OK') {
        onGoogleMapsSuccess(result);
      } else {
        onGoogleMapsError(status);
      }
    });
  };

  const onGoogleMapsSuccess = (result) => {
    console.log("Google Maps route calculation result:", result);
    if (result.routes && result.routes.length > 0) {
      // Store the original result
      setOriginalDirectionsResult(result);
      
      // Analyze safety for each route using real crime data
      const analyzedRoutes = result.routes.map((route, index) => {
        const safetyAnalysis = analyzeGoogleRouteSafety(route, crimesData);
        return {
          ...route,
          safetyAnalysis,
          index
        };
      });

      // Sort routes by safety score (highest first)
      analyzedRoutes.sort((a, b) => b.safetyAnalysis.safetyScore - a.safetyAnalysis.safetyScore);

      // Store routes with safety analysis
      setRoutes(analyzedRoutes);
      setRouteSafetyAnalysis(analyzedRoutes.map(route => route.safetyAnalysis));

      // Display the safest route on map
      displayGoogleRoutes(result, analyzedRoutes);
    } else {
      console.error("No routes found in the result");
    }
  };

  const onGoogleMapsError = (status) => {
    console.error("Error calculating routes:", status);
    setError("Can't calculate routes. Please try again.");
  };

  // Analyze Google Maps route safety using real crime data
  const analyzeGoogleRouteSafety = (route, crimeData) => {
    const routePoints = [];
    
    // Extract points along the Google Maps route
    if (route.overview_path) {
      route.overview_path.forEach(point => {
        routePoints.push({
          lat: point.lat(),
          lng: point.lng()
        });
      });
    }

    let crimeCount = 0;
    let highCrimeCount = 0;
    const safetyRadius = 0.05; // ~5km radius for proximity to crime areas

    // Check each route point against real crime data with proximity-based scoring
    routePoints.forEach(routePoint => {
      crimesData.forEach(crime => {
        if (crime.coordinates && crime.coordinates.lat && crime.coordinates.lng) {
          const distance = calculateDistance(
            routePoint.lat, routePoint.lng,
            crime.coordinates.lat, crime.coordinates.lng
          );
          
          // Use proximity-based scoring instead of binary check
          if (distance <= safetyRadius) {
            // Calculate proximity factor (closer = higher impact)
            const proximityFactor = 1 - (distance / safetyRadius); // 1.0 for exact location, 0.0 for edge of radius
            
            // Determine crime severity based on sections
            let severity = 'Low';
            const sections = crime.sections || '';
            
            // High severity crimes based on legal sections
            if (sections.includes('303') || sections.includes('302') || sections.includes('376') || 
                sections.includes('304') || sections.includes('307') || sections.includes('308')) {
              severity = 'High';
            } else if (sections.includes('324') || sections.includes('325') || sections.includes('326') ||
                      sections.includes('329') || sections.includes('331') || sections.includes('352')) {
              severity = 'Medium';
            }
            
            // Add weighted crime count based on proximity and severity
            if (severity === 'High') {
              crimeCount += proximityFactor * 2; // Double weight for high severity
              highCrimeCount += proximityFactor;
            } else if (severity === 'Medium') {
              crimeCount += proximityFactor * 1.5; // 1.5x weight for medium severity
            } else {
              crimeCount += proximityFactor; // Normal weight for low severity
            }
          }
        }
      });
    });

    // Calculate safety score - LOWER scores for routes with more crimes
    let safetyScore = 100; // Start with perfect score
    
    // Heavily penalize routes that pass through crime areas
    if (crimeCount > 0) {
      safetyScore = Math.max(0, 100 - (crimeCount * 20) - (highCrimeCount * 30));
    }
    
    let safetyLevel = 'Safe';
    let color = 'green';
    let safetyMessage = 'This route appears to be safe with minimal crime activity.';
    
    if (safetyScore < 30) {
      safetyLevel = 'Dangerous';
      color = 'red';
      safetyMessage = `⚠️ HIGH RISK: This route passes near ${Math.round(crimeCount)} crime areas including ${Math.round(highCrimeCount)} high-severity crimes within 5km. Consider an alternative route.`;
    } else if (safetyScore < 70) {
      safetyLevel = 'Medium';
      color = 'yellow';
      safetyMessage = `⚠️ MODERATE RISK: This route passes near ${Math.round(crimeCount)} crime areas including ${Math.round(highCrimeCount)} high-severity crimes within 5km. Exercise caution.`;
    } else if (crimeCount > 0) {
      safetyMessage = `✅ RELATIVELY SAFE: This route passes near ${Math.round(crimeCount)} crime areas but with low severity within 5km. Monitor your surroundings.`;
    }

    return {
      safetyScore,
      safetyLevel,
      color,
      crimeCount,
      highCrimeCount,
      safetyMessage
    };
  };

  // Display Google Maps routes
  const displayGoogleRoutes = (originalResult, analyzedRoutes) => {
    if (analyzedRoutes.length === 0) return;

    // Clear any existing route renderers
    routeRenderers.forEach(renderer => {
      if (renderer) {
        renderer.setMap(null);
      }
    });
    setRouteRenderers([]);

    // Display all routes (up to 3) with different colors
    const routeColors = ['#4285F4', '#34A853', '#EA4335']; // Blue, Green, Red
    const newRenderers = [];
    
    analyzedRoutes.slice(0, 3).forEach((route, index) => {
      // Create a new directions renderer for each route
      const routeRenderer = new window.google.maps.DirectionsRenderer({
        suppressMarkers: index > 0, // Only show markers on the first route
        polylineOptions: {
          strokeColor: routeColors[index],
          strokeWeight: 6,
          strokeOpacity: 0.8
        }
      });

      // Create a result with only this route
      const routeResult = {
        ...originalResult,
        routes: [originalResult.routes[route.index]]
      };

      routeRenderer.setDirections(routeResult);
      routeRenderer.setMap(map);
      newRenderers.push(routeRenderer);
    });

    setRouteRenderers(newRenderers);
  };

  const addRouteShapeToMap = (route, color) => {
    if (route && route.sections) {
      route.sections.forEach((section) => {
        if (section.polyline) {
          let linestring = H.geo.LineString.fromFlexiblePolyline(
            section.polyline
          );
          let polyline = new window.H.map.Polyline(linestring, {
            style: {
              lineWidth: 6, // Increased line width for better visibility
              strokeColor: color,
            },
          });
          map.addObject(polyline);
        }
      });
    } else {
      console.error("Invalid route object:", route);
    }
  };

  const getRouteColorBySafety = (safetyAnalysis) => {
    switch (safetyAnalysis.color) {
      case 'green':
        return "rgba(0, 255, 0, 0.8)"; // Bright Green for safe routes
      case 'yellow':
        return "rgba(255, 255, 0, 0.8)"; // Yellow for medium safety
      case 'red':
        return "rgba(255, 0, 0, 0.8)"; // Red for dangerous routes
      default:
        return "rgba(128, 128, 128, 0.8)"; // Gray for unknown
    }
  };

  // Handle destination input and geocoding
  const handleDestinationSubmit = async (e) => {
    e.preventDefault();
    if (!destination.trim()) {
      setError("Please enter a destination");
      return;
    }

    if (!userLocation) {
      setError("Please allow location access first");
      return;
    }

    if (!map) {
      setError("Map is not ready yet. Please wait a moment and try again.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Geocode the destination
      const destCoords = await geocodeDestination(destination);
      setDestinationCoords(destCoords);

      // Add destination marker
      if (destMarker) {
        destMarker.setMap(null);
      }
      
      const newDestMarker = new window.google.maps.Marker({
        position: { lat: destCoords.lat, lng: destCoords.lng },
        map: map,
        title: "Destination",
        icon: {
          url: "https://maps.google.com/mapfiles/ms/icons/red-dot.png"
        }
      });
      setDestMarker(newDestMarker);

      // Calculate routes
      calculateAndDisplayRoutes(userLocation, destCoords);
    } catch (error) {
      console.error("Error geocoding destination:", error);
      setError("Could not find the destination. Please try a different address.");
    } finally {
      setLoading(false);
    }
  };

  // Function to handle route selection
  const handleRouteSelection = (index) => {
    const selectedRoute = routes[index];
    
    if (!originalDirectionsResult) {
      console.error("Original result not initialized");
      return;
    }
    
    // Update all route renderers to highlight the selected one
    const routeColors = ['#4285F4', '#34A853', '#EA4335']; // Blue, Green, Red
    
    routeRenderers.forEach((renderer, rendererIndex) => {
      if (renderer) {
        const isSelected = rendererIndex === index;
        renderer.setOptions({
          polylineOptions: {
            strokeColor: isSelected ? '#FF6B35' : routeColors[rendererIndex], // Orange for selected
            strokeWeight: isSelected ? 8 : 6,
            strokeOpacity: isSelected ? 1.0 : 0.6
          }
        });
      }
    });

    // Populate navigation instructions for the selected route
    setSelectedRouteIndex(index);

    // Extract instructions from Google Maps route
    const instructions = [];
    if (selectedRoute.legs) {
      selectedRoute.legs.forEach(leg => {
        if (leg.steps) {
          leg.steps.forEach(step => {
            instructions.push({
              instruction: step.instructions,
              distance: step.distance,
              duration: step.duration
            });
          });
        }
      });
    }
    setNavigationInstructions(instructions);

    // Fit the map to show the selected route
    const bounds = new window.google.maps.LatLngBounds();
    if (selectedRoute.bounds) {
      bounds.union(selectedRoute.bounds);
    }
    map.fitBounds(bounds);
  };

  return (
    <>
    <Navbar />
   
    <div className="flex">
      {/* Left Panel */}
      <div className="w-[40%] h-screen p-6 overflow-y-auto">
        <h2 className="text-2xl font-bold mb-4">Your Location</h2>
        {userLocation ? (
          <div>
            <p>Latitude: {userLocation.lat}</p>
            <p>Longitude: {userLocation.lng}</p>
          </div>
        ) : (
          <p>Loading your location...</p>
        )}
        <form
          onSubmit={handleDestinationSubmit}
          className="bg-white shadow-md rounded-lg p-6"
        >
          <h3 className="text-xl font-bold mb-4">Safe Route Planning</h3>
          <input
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="Enter destination address"
            className="w-full p-2 border border-gray-300 rounded mb-4"
            required
            disabled={loading || !map}
          />
          <button
            type="submit"
            disabled={loading || !map || !userLocation}
            className="w-full bg-blue-500 text-white py-2 px-4 rounded hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Calculating Safe Routes..." : 
             !map ? "Map Loading..." :
             !userLocation ? "Getting Location..." :
             "Get Safe Routes"}
          </button>
        </form>

        {!map && (
          <div className="mt-4 p-3 bg-yellow-100 border border-yellow-400 text-yellow-700 rounded">
            ⏳ Loading Google Maps...
          </div>
        )}

        {map && !userLocation && (
          <div className="mt-4 p-3 bg-blue-100 border border-blue-400 text-blue-700 rounded">
            📍 Getting your location...
          </div>
        )}

        {map && userLocation && (
          <div className="mt-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
            ✅ Ready to plan safe routes!
          </div>
        )}
        {routes.length > 0 && (
          <div className="mt-4">
            <h3 className="text-xl font-bold mb-2">Available Routes</h3>
            <p className="mb-2">
              Routes are sorted by safety level based on crime data analysis:
              <span className="text-green-600 ml-1">🟢 Safe</span>,
              <span className="text-yellow-600 ml-1">🟡 Medium</span>,
              <span className="text-red-600 ml-1">🔴 Dangerous</span>
            </p>
            <p className="mb-4 text-sm text-gray-600">
              <span className="inline-block w-3 h-3 bg-blue-500 rounded-full mr-2"></span>Route 1 (Blue) |
              <span className="inline-block w-3 h-3 bg-green-500 rounded-full mr-2 ml-2"></span>Route 2 (Green) |
              <span className="inline-block w-3 h-3 bg-red-500 rounded-full mr-2 ml-2"></span>Route 3 (Red)
            </p>
            <div className="space-y-3">
              {routes.map((route, index) => {
                const safety = route.safetyAnalysis;
                const safetyIcon = safety.color === 'green' ? '🟢' : 
                                 safety.color === 'yellow' ? '🟡' : '🔴';

                return (
                  <div key={index} className="border rounded-lg p-3 bg-white shadow-sm">
                    <div className="flex items-center justify-between">
                    <button
                      onClick={() => handleRouteSelection(index)}
                        className={`hover:underline font-medium flex items-center ${
                          index === 0 ? "font-bold text-lg" : ""
                        }`}
                      >
                        <span className={`inline-block w-3 h-3 rounded-full mr-2 ${
                          index === 0 ? 'bg-blue-500' :
                          index === 1 ? 'bg-green-500' : 'bg-red-500'
                        }`}></span>
                        Route {index + 1} {index === 0 && "(Recommended)"}
                    </button>
                      <span className={`text-sm font-semibold ${
                        safety.color === 'green' ? 'text-green-600' :
                        safety.color === 'yellow' ? 'text-yellow-600' : 'text-red-600'
                      }`}>
                        {safetyIcon} {safety.safetyLevel}
                    </span>
                    </div>
                    
                    <div className="mt-2 text-sm text-gray-600">
                      <div>Safety Score: {safety.safetyScore}/100</div>
                      <div>Crime Incidents: {safety.crimeCount}</div>
                      {safety.highCrimeCount > 0 && (
                        <div className="text-red-600">High Severity Crimes: {safety.highCrimeCount}</div>
                      )}
                      {safety.safetyMessage && (
                        <div className={`mt-2 p-2 rounded text-xs ${
                          safety.color === 'red' ? 'bg-red-50 text-red-700' :
                          safety.color === 'yellow' ? 'bg-yellow-50 text-yellow-700' :
                          'bg-green-50 text-green-700'
                        }`}>
                          {safety.safetyMessage}
                        </div>
                      )}
                    </div>
                    
                    {route.legs && route.legs[0] && (
                      <div className="mt-2 text-xs text-gray-500">
                        Distance: {route.legs[0].distance ? Math.round(route.legs[0].distance.value / 1000) : 'N/A'}km | 
                        Duration: {route.legs[0].duration ? Math.round(route.legs[0].duration.value / 60) : 'N/A'}min
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Navigation Instructions Card */}
        {selectedRouteIndex !== null && (
          <div className="mt-4 bg-white shadow-md rounded-lg p-4 max-h-60 overflow-y-scroll">
            <h3 className="text-xl font-bold mb-2">Navigation Instructions</h3>
            <ul>
              {navigationInstructions.map((action, index) => (
                <li key={index} className="mb-2">
                  {action.instruction}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Right Map Section */}
      <div className="w-[60%] h-[600px]" ref={mapRef}></div>
    </div>
    </>
  );
};

export default GoogleMaps;
