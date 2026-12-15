import subprocess
js=subprocess.run("npx esbuild app.jsx --bundle --format=iife --jsx=transform --minify --charset=utf8",shell=True,check=True,capture_output=True,text=True).stdout.replace("</script","<\\/script")
head='''<title>Reelo Juta Ghar</title>
<meta name="claude:search" content="Footwear brand website for Reelo Juta Ghar in Koteshwor, Kathmandu. Browse categories, filter and search shoes, quick view, save, add to a bag and order. Editorial sportswear look in ink, ivory and orange.">
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap">
<style>
'''+open('style.css').read()+'''</style>
<div id="root"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js"></script>
<script>
'''+js+'</script>\n'
open('../index.html','w').write(head)
