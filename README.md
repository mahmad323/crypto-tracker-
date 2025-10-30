# Crypto Price Tracker

A responsive single-page cryptocurrency price tracker built with React and Tailwind CSS. This application displays live cryptocurrency prices using the CoinGecko public API, with a special focus on the Vanry/USDT pair.

## Features

- Display of top cryptocurrencies by market cap
- Detailed view for each cryptocurrency with price charts
- Search functionality to filter coins by name or symbol
- Dark/light mode toggle
- Responsive design for mobile and desktop
- 7-day price history charts

## Technologies Used

- React (Vite)
- Tailwind CSS for styling
- Axios for API calls
- React Router for navigation
- Chart.js and React-Chartjs-2 for data visualization

## Project Structure

```
src/
├── components/
│   ├── Navbar.jsx - Navigation bar with search and dark mode toggle
│   ├── CoinList.jsx - Container for displaying the list of cryptocurrencies
│   ├── CoinCard.jsx - Card component for individual cryptocurrency display
│   ├── CoinDetail.jsx - Detailed view of a cryptocurrency with chart
├── pages/
│   ├── Home.jsx - Homepage displaying the list of cryptocurrencies
│   ├── Detail.jsx - Detail page for a specific cryptocurrency
├── App.jsx - Main application component with routing
├── main.jsx - Entry point
├── index.css - Global styles and Tailwind directives
```

## AI Assistance

This project was developed with the assistance of an AI coding agent. The AI helped with:

- Setting up the project structure and configuration files
- Creating React components with Tailwind CSS styling
- Implementing the API calls to CoinGecko
- Setting up the routing between pages
- Implementing the dark/light mode toggle functionality
- Creating the search functionality
- Implementing the chart visualization for cryptocurrency price history

## Getting Started

1. Clone the repository
2. Install dependencies:
   ```
   npm install
   ```
3. Start the development server:
   ```
   npm run dev
   ```
4. Open your browser and navigate to the URL displayed in the terminal

## API Used

This project uses the free CoinGecko API to fetch cryptocurrency data:
- List of cryptocurrencies: `https://api.coingecko.com/api/v3/coins/markets`
- Price history data: `https://api.coingecko.com/api/v3/coins/{id}/market_chart`

## License

MIT