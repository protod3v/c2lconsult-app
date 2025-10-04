import tailwindcss from "@tailwindcss/vite";


/** @type {import('vite').UserConfig} */
export default {
  plugins: [
    tailwindcss()
  ],
  publicDir: false,
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
      }
    }
  },
	build: {
		outDir: './dist/assets',
		assetsDir: '',
		rollupOptions: {
			input: ['./src/_scripts/_main.js', './src/_styles/_main.css'],
      output: {
        entryFileNames: `[name].js`,
        chunkFileNames: `[name].js`,
        assetFileNames: `[name].[ext]`
      }
		},
	},
}
