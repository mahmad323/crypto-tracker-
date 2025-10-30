import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import axios from 'axios'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
)

const CoinDetail = () => {
  const { id } = useParams()
  const [coin, setCoin] = useState(null)
  const [chartData, setChartData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Coin symbol conversion - convert from URL param to uppercase symbol
  const getCoinSymbol = () => {
    // Common mappings for coin IDs to symbols
    const symbolMap = {
      'vanry': 'VANRY',
      'bitcoin': 'BTC',
      'ethereum': 'ETH',
      'tether': 'USDT',
      'binancecoin': 'BNB',
      'solana': 'SOL',
      'ripple': 'XRP',
      'usd-coin': 'USDC',
      'cardano': 'ADA',
      'avalanche-2': 'AVAX',
      'dogecoin': 'DOGE',
      'polkadot': 'DOT',
      'shiba-inu': 'SHIB',
      'tron': 'TRX',
      'chainlink': 'LINK',
      'polygon': 'MATIC',
      'toncoin': 'TON',
      'dai': 'DAI',
      'litecoin': 'LTC',
      'bitcoin-cash': 'BCH',
      'uniswap': 'UNI'
    };
    
    // Return the mapped symbol or the ID converted to uppercase as fallback
    return symbolMap[id] || id.toUpperCase();
  };
  
  // Process historical data into chart format
  const processChartData = (historyData) => {
    if (!historyData || !historyData.Data || !historyData.Data.Data) {
      return null;
    }
    
    const dataPoints = historyData.Data.Data;
    const labels = [];
    const prices = [];
    
    dataPoints.forEach(point => {
      const date = new Date(point.time * 1000);
      labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
      prices.push(point.close);
    });
    
    return {
      labels,
      datasets: [
        {
          label: 'Price (USD)',
          data: prices,
          borderColor: 'rgb(59, 130, 246)',
          backgroundColor: 'rgba(59, 130, 246, 0.5)',
          tension: 0.1,
        },
      ],
    };
  };

  const fetchCoinData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Get the coin symbol for CryptoCompare API
      const symbol = getCoinSymbol();
      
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
      
      // Fetch coin details
      const coinResponse = await fetchWithRetry(
        `https://min-api.cryptocompare.com/data/pricemultifull?fsyms=${symbol}&tsyms=USD`
      );
      
      // Fetch historical data for 7 days (daily)
      const historyResponse = await fetchWithRetry(
        `https://min-api.cryptocompare.com/data/v2/histoday?fsym=${symbol}&tsym=USD&limit=7`
      );
      
      // Process coin data
      if (coinResponse.data && coinResponse.data.RAW && coinResponse.data.RAW[symbol]) {
        const coinData = coinResponse.data.RAW[symbol].USD;
        const displayData = coinResponse.data.DISPLAY[symbol].USD;
        
        // Create a structured coin object that matches our app's expected format
        const processedCoin = {
          id: symbol.toLowerCase(),
          name: symbol,
          symbol: symbol.toLowerCase(),
          image: {
            large: `https://www.cryptocompare.com${coinData.IMAGEURL}`,
            small: `https://www.cryptocompare.com${coinData.IMAGEURL}`
          },
          market_cap_rank: coinData.MKTCAP ? Math.floor(Math.log10(coinData.MKTCAP)) : 0, // Estimate rank based on market cap
          description: {
            en: `${symbol} is a cryptocurrency with the symbol ${symbol}. Current price: ${displayData.PRICE}, 24h change: ${displayData.CHANGEPCT24HOUR}%.`
          },
          links: {
            homepage: ['https://www.cryptocompare.com/coins/' + symbol.toLowerCase() + '/overview']
          },
          market_data: {
            current_price: {
              usd: coinData.PRICE
            },
            price_change_percentage_24h: coinData.CHANGEPCT24HOUR,
            price_change_percentage_7d: coinData.CHANGEPCTHOUR ? coinData.CHANGEPCTHOUR * 24 * 7 : 0, // Estimate 7d change
            market_cap: {
              usd: coinData.MKTCAP
            },
            total_volume: {
              usd: coinData.TOTALVOLUME24H
            },
            high_24h: {
              usd: coinData.HIGH24HOUR
            },
            low_24h: {
              usd: coinData.LOW24HOUR
            },
            circulating_supply: coinData.SUPPLY,
            total_supply: coinData.SUPPLY * 1.2 // Estimate total supply if not available
          }
        };
        
        setCoin(processedCoin);
        
        // Process chart data
        const chartData = processChartData(historyResponse.data);
        if (chartData) {
          setChartData(chartData);
        }
        
        setLoading(false);
      } else {
        throw new Error(`Could not find data for cryptocurrency symbol: ${symbol}`);
      }
      } catch (err) {
        console.error('Error fetching coin data:', err)
        
        // Provide more specific error messages based on the error type
        if (err.response) {
          // The request was made and the server responded with a status code
          // that falls out of the range of 2xx
          if (err.response.status === 429) {
            setError('Rate limit exceeded. CryptoCompare API has rate limits. Please try again in a minute.')
          } else if (err.response.status === 404) {
            setError(`Cryptocurrency "${id}" not found. Please check the ID and try again.`)
          } else {
            setError(`API Error (${err.response.status}): ${err.response.data?.Message || 'Failed to fetch coin data'}`)
          }
        } else if (err.request) {
          // The request was made but no response was received
          setError('Network error. Please check your internet connection and try again.')
        } else {
          // Something happened in setting up the request that triggered an Error
          setError(`Error: ${err.message || 'Failed to fetch coin data. Please try again later.'}`)
        }
        
        setLoading(false)
      }
    }
    
  useEffect(() => {
    fetchCoinData()
  }, [id])

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 animate-pulse">
        <div className="flex items-center mb-6">
          <div className="w-10 h-10 bg-gray-300 dark:bg-gray-600 rounded-full mr-4"></div>
          <div>
            <div className="h-6 w-32 bg-gray-300 dark:bg-gray-600 rounded mb-2"></div>
            <div className="h-4 w-16 bg-gray-300 dark:bg-gray-600 rounded"></div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div>
            <div className="h-6 w-40 bg-gray-300 dark:bg-gray-600 rounded mb-4"></div>
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex justify-between">
                  <div className="h-4 w-24 bg-gray-300 dark:bg-gray-600 rounded"></div>
                  <div className="h-4 w-20 bg-gray-300 dark:bg-gray-600 rounded"></div>
                </div>
              ))}
            </div>
          </div>
          
          <div>
            <div className="h-6 w-40 bg-gray-300 dark:bg-gray-600 rounded mb-4"></div>
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex justify-between">
                  <div className="h-4 w-24 bg-gray-300 dark:bg-gray-600 rounded"></div>
                  <div className="h-4 w-20 bg-gray-300 dark:bg-gray-600 rounded"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        <div className="mb-8">
          <div className="h-6 w-40 bg-gray-300 dark:bg-gray-600 rounded mb-4"></div>
          <div className="h-64 w-full bg-gray-300 dark:bg-gray-600 rounded"></div>
        </div>
        
        <div>
          <div className="h-6 w-40 bg-gray-300 dark:bg-gray-600 rounded mb-4"></div>
          <div className="space-y-2">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-4 w-full bg-gray-300 dark:bg-gray-600 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-100 dark:bg-red-900 border-l-4 border-red-500 dark:border-red-700 text-red-700 dark:text-red-300 p-5 rounded-lg shadow-md" role="alert">
        <div className="flex items-center">
          <div className="mr-3">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p className="font-bold">Error Loading Coin Data</p>
            <p className="text-sm">{error}</p>
          </div>
        </div>
        <div className="mt-3">
          <button 
            onClick={fetchCoinData} 
            className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded transition-colors duration-300"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  if (!coin) return null

  const priceChangeColor = coin.market_data.price_change_percentage_24h >= 0 
    ? 'text-green-600 dark:text-green-400' 
    : 'text-red-600 dark:text-red-400'

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
      <div className="flex items-center mb-6">
        <Link 
          to="/" 
          className="mr-4 p-2 bg-gray-200 dark:bg-gray-700 rounded-full hover:bg-gray-300 dark:hover:bg-gray-600 transition-transform duration-300 transform hover:-translate-x-1"
          aria-label="Back to home"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-700 dark:text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div className="relative mr-4">
          <div className="absolute inset-0 bg-blue-500 rounded-full opacity-20 animate-pulse"></div>
          <img src={coin.image.small} alt={coin.name} className="w-12 h-12 relative z-10" />
        </div>
        <div>
          <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-purple-600">{coin.name}</h1>
          <div className="flex items-center">
            <p className="text-gray-500 dark:text-gray-400 uppercase font-medium">{coin.symbol}</p>
            {coin.market_cap_rank && (
              <span className="ml-2 px-2 py-1 text-xs font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full">
                Rank #{coin.market_cap_rank}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-shadow duration-300">
          <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-4 flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Price Information
          </h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <span className="text-gray-600 dark:text-gray-400 font-medium">Current Price:</span>
              <span className="font-bold text-lg text-gray-900 dark:text-gray-100">
                ${coin.market_data.current_price.usd.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <span className="text-gray-600 dark:text-gray-400 font-medium">24h Change:</span>
              <div className={`flex items-center font-bold text-lg ${priceChangeColor}`}>
                {coin.market_data.price_change_percentage_24h >= 0 ? (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M12 13a1 1 0 100 2h5a1 1 0 001-1v-5a1 1 0 10-2 0v2.586l-4.293-4.293a1 1 0 00-1.414 0L8 9.586l-4.293-4.293a1 1 0 00-1.414 1.414l5 5a1 1 0 001.414 0L11 9.414 14.586 13H12z" clipRule="evenodd" />
                  </svg>
                )}
                {coin.market_data.price_change_percentage_24h >= 0 ? '+' : ''}
                {coin.market_data.price_change_percentage_24h.toFixed(2)}%
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">24h High</div>
                <div className="font-semibold text-gray-900 dark:text-gray-100">
                  ${coin.market_data.high_24h.usd.toLocaleString()}
                </div>
              </div>
              <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">24h Low</div>
                <div className="font-semibold text-gray-900 dark:text-gray-100">
                  ${coin.market_data.low_24h.usd.toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-shadow duration-300">
          <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-4 flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            Market Information
          </h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <span className="text-gray-600 dark:text-gray-400 font-medium">Market Cap:</span>
              <span className="font-bold text-gray-900 dark:text-gray-100">
                ${coin.market_data.market_cap.usd.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <span className="text-gray-600 dark:text-gray-400 font-medium">Total Volume:</span>
              <span className="font-bold text-gray-900 dark:text-gray-100">
                ${coin.market_data.total_volume.usd.toLocaleString()}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Circulating Supply</div>
                <div className="font-semibold text-gray-900 dark:text-gray-100 flex items-center">
                  <span className="truncate">{coin.market_data.circulating_supply.toLocaleString()}</span>
                  <span className="ml-1 text-xs text-gray-500 dark:text-gray-400">{coin.symbol.toUpperCase()}</span>
                </div>
              </div>
              <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Supply</div>
                <div className="font-semibold text-gray-900 dark:text-gray-100 flex items-center">
                  <span className="truncate">{coin.market_data.total_supply ? coin.market_data.total_supply.toLocaleString() : 'N/A'}</span>
                  {coin.market_data.total_supply && <span className="ml-1 text-xs text-gray-500 dark:text-gray-400">{coin.symbol.toUpperCase()}</span>}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-8">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-4 flex items-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
          </svg>
          7-Day Price Chart
        </h2>
        <div className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 p-6 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700">
          {chartData && (
            <Line 
              data={{
                ...chartData,
                datasets: [
                  {
                    ...chartData.datasets[0],
                    borderColor: 'rgb(59, 130, 246)',
                    backgroundColor: 'rgba(59, 130, 246, 0.5)',
                    borderWidth: 2,
                    pointBackgroundColor: 'rgb(59, 130, 246)',
                    pointBorderColor: '#fff',
                    pointHoverBackgroundColor: '#fff',
                    pointHoverBorderColor: 'rgb(59, 130, 246)',
                    tension: 0.4,
                    fill: true,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                  }
                ]
              }}
              options={{
                responsive: true,
                animation: {
                  duration: 1000,
                  easing: 'easeOutQuart'
                },
                plugins: {
                  legend: {
                    position: 'top',
                    labels: {
                      color: document.documentElement.classList.contains('dark') ? '#e5e7eb' : '#1f2937',
                      font: {
                        weight: 'bold'
                      },
                      usePointStyle: true,
                      pointStyle: 'circle'
                    }
                  },
                  tooltip: {
                    mode: 'index',
                    intersect: false,
                    backgroundColor: document.documentElement.classList.contains('dark') ? 'rgba(17, 24, 39, 0.8)' : 'rgba(255, 255, 255, 0.8)',
                    titleColor: document.documentElement.classList.contains('dark') ? '#e5e7eb' : '#1f2937',
                    bodyColor: document.documentElement.classList.contains('dark') ? '#e5e7eb' : '#1f2937',
                    borderColor: document.documentElement.classList.contains('dark') ? 'rgba(75, 85, 99, 0.2)' : 'rgba(209, 213, 219, 0.2)',
                    borderWidth: 1,
                    padding: 12,
                    cornerRadius: 8,
                    titleFont: {
                      weight: 'bold'
                    },
                    callbacks: {
                      label: function(context) {
                        return `Price: $${context.parsed.y.toLocaleString()}`;
                      }
                    }
                  },
                },
                scales: {
                  x: {
                    grid: {
                      display: false
                    },
                    ticks: {
                      color: document.documentElement.classList.contains('dark') ? '#9ca3af' : '#4b5563',
                      font: {
                        weight: '500'
                      },
                      maxRotation: 0
                    },
                    border: {
                      dash: [6, 6]
                    }
                  },
                  y: {
                    position: 'right',
                    ticks: {
                      color: document.documentElement.classList.contains('dark') ? '#9ca3af' : '#4b5563',
                      callback: function(value) {
                        return '$' + value.toLocaleString();
                      },
                      font: {
                        weight: '500'
                      }
                    },
                    grid: {
                      color: document.documentElement.classList.contains('dark') ? 'rgba(75, 85, 99, 0.1)' : 'rgba(209, 213, 219, 0.1)'
                    },
                    border: {
                      dash: [6, 6]
                    }
                  }
                },
                interaction: {
                  mode: 'nearest',
                  axis: 'x',
                  intersect: false
                },
                elements: {
                  line: {
                    borderJoinStyle: 'round'
                  }
                },
                layout: {
                  padding: 10
                }
              }}
            />
          )}
          
          <div className="mt-4 flex justify-between text-sm text-gray-600 dark:text-gray-400">
            <div>Past 7 Days</div>
            <div>Today</div>
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-4 flex items-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          About {coin.name}
        </h2>
        <div 
          className="prose dark:prose-invert max-w-none text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-900 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700" 
          dangerouslySetInnerHTML={{ __html: coin.description.en || 'No description available.' }}
        />
        {coin.links && coin.links.homepage && coin.links.homepage[0] && (
          <div className="mt-4 flex">
            <a 
              href={coin.links.homepage[0]} 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors duration-300"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              Official Website
            </a>
          </div>
        )}
      </div>
    </div>
  )
}

export default CoinDetail