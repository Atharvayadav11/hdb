import React, { useEffect, useState } from "react";
import axios from "axios";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Navbar from "../shared/Navbar";

const FIRSTable = () => {
  const [data, setData] = useState([]);
  const [district, setDistrict] = useState("");
  const [year, setYear] = useState("");
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    fetchData();
  }, [district, year, page]);

  const fetchData = async () => {
    setLoading(true);
    try {
      let url = 'http://localhost:3001/api/firs';
      const params = new URLSearchParams();
      
      if (district) params.append('district', district);
      if (year) params.append('year', year);
      params.append('page', page);
      params.append('limit', '10');
      
      if (params.toString()) {
        url += `?${params.toString()}`;
      }
      
      console.log('Fetching from:', url);
      const res = await axios.get(url);
      console.log('API Response:', res.data);
      
      setData(res.data.data || res.data);
      setTotalPages(res.data.totalPages || Math.ceil((res.data.data || res.data).length / 10));
    } catch (error) {
      console.error("Error fetching data:", error);
      // Fallback to static data if API fails
      setData([
        {
          srNo: 21,
          state: "MAHARASHTRA",
          district: "PALGHAR",
          policeStation: "BOISAR",
          year: 2025,
          firNumber: "313",
          registrationDate: "22/07/2025 23:26:07",
          firNoWithYear: "0313/2025",
          sections: "भारतीय न्याय संहिता (बी एन एस), 2023 - 3(5),318(4),336(2),336(3),340(2) ;",
          coordinates: {
            lat: 19.7968929,
            lng: 72.7451817
          }
        }
      ]);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage > 0 && newPage <= totalPages) {
      setPage(newPage);
    }
  };

  const districtOptions = [
    "AHMEDNAGAR", "AKOLA", "AMRAVATI CITY", "AMRAVATI RURAL", "BEED", "BHANDARA",
    "BRIHAN MUMBAI CITY", "BULDHANA", "CHANDRAPUR", "CHHATRAPATI SAMBHAJINAGAR (RURAL)",
    "CHHATRAPATI SAMBHAJINAGAR CITY", "DHARASHIV", "DHULE", "GADCHIROLI", "GONDIA",
    "HINGOLI", "JALGAON", "JALNA", "KOLHAPUR", "LATUR", "MIRA-BHAYANDAR, VASAI-VIRAR POLICE COMMISSIONER",
    "NAGPUR CITY", "NAGPUR RURAL", "NANDED", "NANDURBAR", "NASHIK CITY", "NASHIK RURAL",
    "NAVI MUMBAI", "PALGHAR", "PARBHANI", "PIMPRI-CHINCHWAD", "PUNE CITY", "PUNE RURAL",
    "RAIGAD", "RAILWAY CHHATRAPATI SAMBHAJINAGAR", "RAILWAY MUMBAI", "RAILWAY NAGPUR",
    "RAILWAY PUNE", "RATNAGIRI", "SANGLI", "SATARA", "SINDHUDURG", "SOLAPUR CITY",
    "SOLAPUR RURAL", "THANE CITY", "THANE RURAL", "WARDHA", "WASHIM", "YAVATMAL"
  ];

  return (
    <>
    
    <Navbar />
    <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg p-6">
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <select
          value={district}
          onChange={(e) => {
            setDistrict(e.target.value);
            setPage(1);
          }}
          className="border border-gray-300 rounded-md p-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
        >
          <option value="">All Districts</option>
          {districtOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <select
          value={year}
          onChange={(e) => {
            setYear(e.target.value);
            setPage(1);
          }}
          className="border border-gray-300 rounded-md p-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
        >
          <option value="">All Years</option>
          <option value="2023">2023</option>
          <option value="2024">2024</option>
          <option value="2025">2025</option>
        </select>
        <button
          onClick={() => {
            setDistrict("");
            setYear("");
            setPage(1);
          }}
          className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 transition-colors"
        >
          Clear Filters
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Sr No</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">District</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Police Station</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">FIR No</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Registration Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Year</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Coordinates</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
                {data.map((fir, index) => (
                  <tr key={fir._id || index} className="hover:bg-gray-100 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{fir.srNo}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{fir.district}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{fir.policeStation}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{fir.firNoWithYear}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{fir.registrationDate}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{fir.year}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {fir.coordinates ? `${fir.coordinates.lat.toFixed(4)}, ${fir.coordinates.lng.toFixed(4)}` : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.length === 0 && (
            <p className="text-center text-gray-500 dark:text-gray-400 mt-4">No data found</p>
          )}

          {totalPages > 0 && (
            <div className="flex items-center justify-between mt-4">
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page === 1}
                className="flex items-center px-4 py-2 bg-gray-200 text-gray-800 rounded-md disabled:opacity-50 hover:bg-gray-300 transition-colors"
              >
                <ChevronLeft className="mr-2" size={16} />
                Previous
              </button>
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={page === totalPages}
                className="flex items-center px-4 py-2 bg-gray-200 text-gray-800 rounded-md disabled:opacity-50 hover:bg-gray-300 transition-colors"
              >
                Next
                <ChevronRight className="ml-2" size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
    </>
  );
};

export default FIRSTable;