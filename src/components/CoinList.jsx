import CoinCard from './CoinCard'

const CoinSkeleton = () => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-5 border border-gray-200 dark:border-gray-700 animate-pulse">
      <div className="flex items-center space-x-4">
        <div className="w-12 h-12 rounded-full bg-gray-300 dark:bg-gray-600"></div>
        <div>
          <div className="h-5 w-32 bg-gray-300 dark:bg-gray-600 rounded mb-2"></div>
          <div className="h-4 w-16 bg-gray-300 dark:bg-gray-600 rounded"></div>
        </div>
      </div>
      <div className="mt-5 flex justify-between items-end">
        <div>
          <div className="h-7 w-24 bg-gray-300 dark:bg-gray-600 rounded mb-2"></div>
          <div className="h-4 w-16 bg-gray-300 dark:bg-gray-600 rounded"></div>
        </div>
        <div className="rounded-full p-2 bg-gray-300 dark:bg-gray-600 h-8 w-8"></div>
      </div>
    </div>
  )
}

const CoinList = ({ coins, loading, error, onRetry }) => {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {[...Array(8)].map((_, index) => (
          <CoinSkeleton key={index} />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div 
        className="bg-red-100 dark:bg-red-900 border-red-500 dark:border-red-700 text-red-700 dark:text-red-300 border-l-4 p-5 rounded-lg shadow-md mb-6" 
        role="alert"
      >
        <div className="flex items-center">
          <div className="mr-3">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p className="font-bold">Error Loading Data</p>
            <p className="text-sm">{error}</p>
          </div>
        </div>
        <div className="mt-3">
          <button 
            onClick={onRetry} 
            className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded transition-colors duration-300"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  if (!coins || coins.length === 0) {
    return (
      <div className="bg-yellow-100 dark:bg-yellow-900 border-l-4 border-yellow-500 dark:border-yellow-700 text-yellow-700 dark:text-yellow-300 p-5 rounded-lg shadow-md" role="alert">
        <div className="flex items-center">
          <div className="mr-3">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div>
            <p className="font-bold">No Results Found</p>
            <p className="text-sm">No coins match your search criteria. Try adjusting your search terms.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {coins.map(coin => (
        <CoinCard key={coin.FROMSYMBOL} coin={coin} />
      ))}
    </div>
  )
}

export default CoinList