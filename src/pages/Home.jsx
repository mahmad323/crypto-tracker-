import React, { useState, useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import axios from 'axios'
import CoinList from '../components/CoinList'

const Home = () => {
  const [coins, setCoins] = useState([])
  const [filteredCoins, setFilteredCoins] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchParams] = useSearchParams()
  const searchTerm = searchParams.get('search') || ''
  const [sortConfig, setSortConfig] = useState({ key: 'market_cap_rank', direction: 'asc' })
  const [activeTab, setActiveTab] = useState('all')
  const [marketStats, setMarketStats] = useState({
    totalMarketCap: 0,
    totalVolume: 0,
    btcDominance: 0
  })

  // Top cryptocurrencies to fetch from CryptoCompare API
  const topCryptos = ['VANRY', 'BTC', 'ETH', 'USDT', 'BNB', 'SOL', 'XRP', 'USDC', 'ADA', 'AVAX', 'DOGE', 'DOT', 'SHIB', 'TRX', 'LINK', 'MATIC', 'TON', 'DAI', 'LTC', 'BCH'];
  

  const fetchCoins = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Fetch with retry logic
      const fetchWithRetry = async (url, retries = 3, delay = 1000) => {
        for (let i = 0; i < retries; i++) {
          try {
            return await axios.get(url, {
              headers: {
                'Accept': 'application/json',
              },
              timeout: 10000 // 10 second timeout
            });
          } catch (err) {
            if (i === retries - 1) throw err;
            console.log(`Attempt ${i + 1} failed, retrying in ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
            // Increase delay for next retry (exponential backoff)
            delay *= 2;
          }
        }
      };
      
      // Create a comma-separated list of crypto symbols
      const fsyms = topCryptos.join(',');
      
      // Fetch price data for top cryptocurrencies
      const priceResponse = await fetchWithRetry(
        `https://min-api.cryptocompare.com/data/pricemultifull?fsyms=${fsyms}&tsyms=USD`
      );
      
      // Process the data directly from CryptoCompare API
      const processedCoins = [];
      
      if (priceResponse.data && priceResponse.data.RAW) {
        let totalMarketCap = 0;
        let totalVolume = 0;
        let btcMarketCap = 0;
        
        Object.keys(priceResponse.data.RAW).forEach((symbol, index) => {
          const coinData = priceResponse.data.RAW[symbol].USD;
          
          // Add market_cap_rank property for sorting
          coinData.market_cap_rank = index + 1;
          // Add FROMSYMBOL if not present
          coinData.FROMSYMBOL = symbol;
          
          // Calculate market statistics
          if (coinData.MKTCAP) {
            totalMarketCap += coinData.MKTCAP;
            totalVolume += coinData.TOTALVOLUME24H || 0;
            
            // Track Bitcoin's market cap for dominance calculation
            if (symbol === 'BTC') {
              btcMarketCap = coinData.MKTCAP;
            }
          }
          
          processedCoins.push(coinData);
        });
        
        // Calculate Bitcoin dominance
        const btcDominance = totalMarketCap > 0 ? (btcMarketCap / totalMarketCap) * 100 : 0;
        
        // Update market stats
        setMarketStats({
          totalMarketCap,
          totalVolume,
          btcDominance
        });
        
        setCoins(processedCoins);
        setLoading(false);
      } else {
        throw new Error('Invalid response format from CryptoCompare API');
      }
    } catch (err) {
      console.error('Error fetching coins:', err)
      
      // Provide more specific error messages based on the error type
      if (err.response) {
        // The request was made and the server responded with a status code
        // that falls out of the range of 2xx
        if (err.response.status === 429) {
          setError('Rate limit exceeded. Please try again in a minute.')
        } else {
          setError(`API Error (${err.response.status}): ${err.response.data?.Message || 'Failed to fetch cryptocurrency data'}`)
        }
      } else if (err.request) {
        // The request was made but no response was received
        setError('Network error. Please check your internet connection and try again.')
      } else {
        // Something happened in setting up the request that triggered an Error
        setError(`Error: ${err.message || 'Failed to fetch cryptocurrency data. Please try again later.'}`)
      }
      
      setLoading(false)
    }
  }
  
  // Function to retry fetching coins
  const handleRetry = () => {
    fetchCoins()
  }
  
  useEffect(() => {
    fetchCoins()
  }, [])
  
  // Handle null or undefined values for proper sorting with CryptoCompare API data
  const getSortableValue = (coin, key) => {
    const value = coin[key];
    return value === null || value === undefined ? (sortConfig.direction === 'asc' ? Infinity : -Infinity) : value;
  };
  
  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };
  
  // Filter by tab
  const filterByTab = (coins) => {
    if (activeTab === 'all') return coins;
    if (activeTab === 'gainers') return coins.filter(coin => coin && coin.CHANGEPCT24HOUR && coin.CHANGEPCT24HOUR > 0);
    if (activeTab === 'losers') return coins.filter(coin => coin && coin.CHANGEPCT24HOUR && coin.CHANGEPCT24HOUR < 0);
    return coins;
  };

  // Sort coins based on sortConfig with proper handling of null/undefined values
  const sortedCoins = useMemo(() => {
    let sortableCoins = [...filteredCoins];
    if (sortConfig.key) {
      sortableCoins.sort((a, b) => {
        const aValue = getSortableValue(a, sortConfig.key);
        const bValue = getSortableValue(b, sortConfig.key);
        
        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableCoins;
  }, [filteredCoins, sortConfig]);

  // Filter coins based on search term and active tab
  useEffect(() => {
    if (!searchTerm) {
      setFilteredCoins(filterByTab(coins))
      return
    }
    
    const filtered = coins.filter(coin => {
      // Check if coin has FROMSYMBOL property before filtering
      if (coin && coin.FROMSYMBOL) {
        return coin.FROMSYMBOL.toLowerCase().includes(searchTerm.toLowerCase())
      }
      return false
    })
    
    setFilteredCoins(filterByTab(filtered))
  }, [coins, searchTerm, activeTab])

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
          Cryptocurrency Market
        </h1>
        <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
          Track real-time cryptocurrency prices, market caps, and trends. Stay updated with the latest market movements.
        </p>
      </div>
      
      <div className="flex flex-col sm:flex-row justify-between items-center mb-6 space-y-4 sm:space-y-0">
        {/* Filter tabs */}
        <div className="flex space-x-2 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
          <button 
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-md transition-all duration-200 ${activeTab === 'all' ? 'bg-white dark:bg-gray-700 shadow-md' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'}`}
          >
            All
          </button>
          <button 
            onClick={() => setActiveTab('gainers')}
            className={`px-4 py-2 rounded-md transition-all duration-200 ${activeTab === 'gainers' ? 'bg-white dark:bg-gray-700 shadow-md' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'}`}
          >
            Gainers
          </button>
          <button 
            onClick={() => setActiveTab('losers')}
            className={`px-4 py-2 rounded-md transition-all duration-200 ${activeTab === 'losers' ? 'bg-white dark:bg-gray-700 shadow-md' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'}`}
          >
            Losers
          </button>
        </div>
        
        {/* Sort dropdown */}
        <div className="relative">
          <select 
            onChange={(e) => requestSort(e.target.value)}
            className="appearance-none bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg py-2 px-4 pr-8 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="market_cap_rank">Sort by Rank</option>
            <option value="PRICE">Sort by Price</option>
            <option value="CHANGEPCT24HOUR">Sort by 24h Change</option>
            <option value="MKTCAP">Sort by Market Cap</option>
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700 dark:text-gray-300">
            <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
              <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
            </svg>
          </div>
        </div>
      </div>
      
      <CoinList coins={sortedCoins} loading={loading} error={error} onRetry={handleRetry} />
      
      <div className="mt-12 p-6 bg-blue-50 dark:bg-gray-800 rounded-xl shadow-md">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-4">Market Insights</h2>
        <p className="text-gray-700 dark:text-gray-300 mb-4">
          The cryptocurrency market is highly volatile and can change rapidly. Always do your own research before making investment decisions.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-gray-700 p-4 rounded-lg shadow">
            <h3 className="font-bold text-gray-800 dark:text-gray-200">Market Cap</h3>
            <p className="text-gray-600 dark:text-gray-400">Total value of all cryptocurrencies</p>
            <p className="text-xl font-bold mt-2 text-blue-600 dark:text-blue-400">
              ${marketStats.totalMarketCap > 0 ? (marketStats.totalMarketCap / 1000000000).toFixed(2) + 'B' : 'Loading...'}
            </p>
          </div>
          <div className="bg-white dark:bg-gray-700 p-4 rounded-lg shadow">
            <h3 className="font-bold text-gray-800 dark:text-gray-200">Volume</h3>
            <p className="text-gray-600 dark:text-gray-400">Amount of crypto traded in 24h</p>
            <p className="text-xl font-bold mt-2 text-purple-600 dark:text-purple-400">
              ${marketStats.totalVolume > 0 ? (marketStats.totalVolume / 1000000000).toFixed(2) + 'B' : 'Loading...'}
            </p>
          </div>
          <div className="bg-white dark:bg-gray-700 p-4 rounded-lg shadow">
            <h3 className="font-bold text-gray-800 dark:text-gray-200">Dominance</h3>
            <p className="text-gray-600 dark:text-gray-400">Bitcoin's share of total market cap</p>
            <p className="text-xl font-bold mt-2 text-amber-600 dark:text-amber-400">
              {marketStats.btcDominance > 0 ? marketStats.btcDominance.toFixed(2) + '%' : 'Loading...'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Home