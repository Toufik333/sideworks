from bs4 import BeautifulSoup
import requests
import csv

url = 'https://books.toscrape.com'

response = requests.get(url)

if response.status_code == 200:
    print("Success! Page retrieved successfully.")
else:
    print("Failed to retrieve the page.")
    
    
#print(response.text)  # Print the HTML content of the page

soup = BeautifulSoup(response.text, 'html.parser')
books = soup.find_all('article', class_='product_pod')


    
with open('webScraping1/books.csv', 'w', newline='', encoding='utf-8') as csvfile:
    fieldnames = ['Title', 'Price', 'Availability']
    writer = csv.DictWriter(csvfile, fieldnames=fieldnames)
    writer.writeheader()

    for book in books:
        title_tag = book.find('h3')
        link = title_tag.find('a') if title_tag else None
        price_tag = book.find('p', class_='price_color')
        availability_tag = book.find('p', class_='instock availability')

        if link and price_tag and availability_tag:
            title = link.get('title', '').strip()
            price = price_tag.text
            availability = availability_tag.text.strip()
            writer.writerow({'Title': title, 'Price': price, 'Availability': availability})
    
    