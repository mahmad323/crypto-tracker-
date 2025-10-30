import { Link } from 'react-router-dom'
import { useState } from 'react'

const CoinCard = ({ coin }) => {
  const [isHovered, setIsHovered] = useState(false)
  const priceChangeColor = coin.CHANGEPCT24HOUR >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
  const priceChangeIconColor = coin.CHANGEPCT24HOUR >= 0 ? 'text-green-500' : 'text-red-500'

  return (
    <Link 
      to={`/coin/${coin.FROMSYMBOL.toLowerCase()}`} 
      className="block transform transition-all duration-300 hover:scale-[1.02]" 
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={`relative overflow-hidden bg-gradient-to-br from-white to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-xl shadow-md hover:shadow-xl transition-all duration-300 p-5 border border-gray-200 dark:border-gray-700 ${isHovered ? 'border-blue-400 dark:border-blue-500' : ''}`}>
        {/* Background decoration */}
        <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-gradient-to-br from-blue-500/10 to-purple-500/10 dark:from-blue-500/20 dark:to-purple-500/20 blur-xl"></div>
        
        <div className="flex items-center space-x-4">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full blur-sm transform scale-125 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <img 
              src={`https://www.cryptocompare.com${coin.IMAGEURL}`} 
              alt={coin.FROMSYMBOL} 
              className="w-12 h-12 object-contain rounded-full bg-white dark:bg-gray-700 p-1 shadow-md z-10 relative transform transition-transform duration-300 hover:rotate-12" 
            />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-800 dark:text-gray-200">{coin.FROMSYMBOL}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 uppercase font-medium">{coin.FROMSYMBOL}</p>
          </div>
        </div>
        
        <div className="mt-5 flex justify-between items-end">
          <div>
            <p className="text-2xl font-extrabold bg-gradient-to-r from-gray-800 to-gray-600 dark:from-gray-200 dark:to-gray-400 bg-clip-text text-transparent">
              ${coin.PRICE.toLocaleString()}
            </p>
            <div className="flex items-center mt-1">
              <div className={`mr-1 ${priceChangeIconColor}`}>
                {coin.CHANGEPCT24HOUR >= 0 ? (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0v-8m0 8l-8-8-4 4-6-6" />
                  </svg>
                )}
              </div>
              <p className={`text-sm font-bold ${priceChangeColor}`}>
                {coin.CHANGEPCT24HOUR >= 0 ? '+' : ''}{coin.CHANGEPCT24HOUR.toFixed(2)}%
              </p>
            </div>
          </div>
          
          <div className={`rounded-full p-2 ${isHovered ? 'bg-blue-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'} transition-all duration-300`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </div>
      </div>
    </Link>
  )
}

export default CoinCard