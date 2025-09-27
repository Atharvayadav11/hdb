import React, { useEffect, useRef, useState } from 'react';
import crimesData from '../../../crimes.json';

const CrimeHeatmap = () => {
  const mapRef = useRef(null);
  const [map, setMap] = useState(null);

  useEffect(() => {
    // Map initialization with real crime data
    const initMap = () => {
      if (!mapRef.current || !window.google) return;

      // Center on Maharashtra (average of all crime locations)
      const maharashtra = { lat: 19.7515, lng: 75.7139 };
      
      const newMap = new window.google.maps.Map(mapRef.current, {
        zoom: 6,
        center: maharashtra,
        mapTypeId: 'roadmap'
      });

      setMap(newMap);

      // Add markers for each crime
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
            map: newMap,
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
            infoWindow.open(newMap, marker);
          });
          
          markerCount++;
        }
      });
      
      console.log('Markers created:', markerCount);
    };

    // Load Google Maps script
    if (!window.google) {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=AIzaSyDZqbb5LcMNjJsqQr1D2FurLDWpIpdti-4`;
      script.async = true;
      script.defer = true;
      script.onload = initMap;
      document.head.appendChild(script);
    } else {
      initMap();
    }
  }, []);


  return (
    <div className="w-full h-full">
      <div 
        ref={mapRef} 
        className="w-full h-96 rounded-lg shadow-lg"
        style={{ minHeight: '400px' }}
      />
    </div>
  );
};

export default CrimeHeatmap;
