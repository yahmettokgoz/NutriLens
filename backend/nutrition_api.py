import requests
import os
from dotenv import load_dotenv

load_dotenv()

USDA_API_KEY = os.getenv('USDA_API_KEY')
USDA_API_URL = 'https://api.nal.usda.gov/fdc/v1/foods/search'

def search_food(food_name):
    """
    USDA FoodData Central API'den besin bilgilerini çeker
    
    Args:
        food_name: Besin adı (örn: "pizza", "chicken")
        
    Returns:
        dict: Besin bilgileri (kalori, protein, karbonhidrat, yağ)
    """
    try:
        params = {
            'api_key': USDA_API_KEY,
            'query': food_name,
            'pageSize': 1,
            'dataType': ['Survey (FNDDS)', 'Foundation', 'Branded']
        }
        
        response = requests.get(USDA_API_URL, params=params)
        response.raise_for_status()
        
        data = response.json()
        
        if not data.get('foods') or len(data['foods']) == 0:
            return None
        
        food = data['foods'][0]
        nutrients = {}
        
        # Besin değerlerini çıkar
        for nutrient in food.get('foodNutrients', []):
            nutrient_name = nutrient.get('nutrientName', '').lower()
            nutrient_value = nutrient.get('value', 0)
            
            # Kalori (Energy)
            if 'energy' in nutrient_name and nutrient_value > 0:
                if 'kcal' in nutrient.get('unitName', '').lower():
                    nutrients['calories'] = round(nutrient_value, 1)
            
            # Protein
            elif 'protein' in nutrient_name:
                nutrients['protein'] = round(nutrient_value, 1)
            
            # Karbonhidrat
            elif 'carbohydrate' in nutrient_name and 'by difference' in nutrient_name:
                nutrients['carbs'] = round(nutrient_value, 1)
            
            # Yağ
            elif nutrient_name == 'total lipid (fat)':
                nutrients['fat'] = round(nutrient_value, 1)
        
        # Eksik değerleri 0 yap
        result = {
            'name': food.get('description', food_name),
            'calories': nutrients.get('calories', 0),
            'protein': nutrients.get('protein', 0),
            'carbs': nutrients.get('carbs', 0),
            'fat': nutrients.get('fat', 0),
            'serving_size': '100g'
        }
        
        return result
        
    except Exception as e:
        print(f"USDA API Error: {str(e)}")
        return None

def get_nutrition_info(food_name, portion_grams=100):
    """
    Besin adına göre besin değerlerini getirir ve porsiyon boyutuna göre hesaplar
    
    Args:
        food_name: Besin adı
        portion_grams: Porsiyon gramı (default: 100g)
        
    Returns:
        dict: Besin bilgileri
    """
    nutrition = search_food(food_name)
    
    if not nutrition:
        # USDA'da bulunamazsa default değerler
        return {
            'name': food_name.title(),
            'calories': 0,
            'protein': 0,
            'carbs': 0,
            'fat': 0,
            'serving_size': f'{portion_grams}g',
            'error': 'Nutrition data not found'
        }
    
    # 100g bazında gelen değerleri porsiyon boyutuna göre hesapla
    ratio = portion_grams / 100.0
    
    return {
        'name': nutrition['name'],
        'calories': round(nutrition['calories'] * ratio, 1),
        'protein': round(nutrition['protein'] * ratio, 1),
        'carbs': round(nutrition['carbs'] * ratio, 1),
        'fat': round(nutrition['fat'] * ratio, 1),
        'serving_size': f'{portion_grams}g'
    }
