# Judge0 / RapidAPI setup

1. Subscribe to the Judge0 CE API in RapidAPI and copy the RapidAPI application key.
2. Add the key to `backend/.env`:

   ```dotenv
   RAPIDAPI_KEY=your_rapidapi_key
   JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com/submissions
   JUDGE0_RAPIDAPI_HOST=judge0-ce.p.rapidapi.com
   ```

3. From the backend directory, refresh Laravel configuration and restart the API:

   ```powershell
   php artisan config:clear
   php artisan serve
   ```

Keep the RapidAPI key in the backend environment only. Do not put it in a `VITE_*` variable or send it from the browser.

The runner supports C, C++, C#, Go, Java, JavaScript, PHP, Python, Ruby, Rust, and TypeScript. It returns standard output, compiler/runtime errors, Judge0 status, execution time, and memory usage. Program input is sent as stdin.
