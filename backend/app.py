from flask import Flask, jsonify, request
from flask_cors import CORS
from model import get_model
from nutrition_api import get_nutrition_info
import base64

app = Flask(__name__)
CORS(app)

@app.route('/', methods=['GET'])
def home():
    return jsonify({"message": "Flask Backend is running!"})

@app.route('/api/test', methods=['GET'])
def test():
    return jsonify({"status": "success", "data": "API is working"})

@app.route('/api/predict', methods=['POST'])
def predict():
    """
    Görüntüden yemek tahmini yapar ve besin değerlerini döndürür
    
    Request body:
    {
        "image": "base64_encoded_image_string",
        "portion_grams": 100 (optional, default: 100)
    }
    """
    try:
        # JSON'dan image data al
        data = request.get_json()
        
        if 'image' not in data:
            return jsonify({
                'success': False,
                'error': 'No image provided'
            }), 400
        
        # Base64 decode
        image_data = data['image']
        
        # Base64 prefix varsa kaldır (data:image/jpeg;base64,)
        if ',' in image_data:
            image_data = image_data.split(',')[1]
        
        image_bytes = base64.b64decode(image_data)
        
        # Model ile tahmin yap
        model = get_model()
        result = model.predict(image_bytes)
        
        if not result['success']:
            return jsonify(result)
        
        # Porsiyon boyutu
        portion_grams = data.get('portion_grams', 100)
        
        # USDA API'den besin değerlerini çek
        food_name = result['prediction'].lower()
        nutrition = get_nutrition_info(food_name, portion_grams)
        
        # Sonucu birleştir
        result['nutrition'] = nutrition
        
        return jsonify(result)
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
