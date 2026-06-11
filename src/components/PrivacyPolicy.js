import React from 'react';
import styles from './PrivacyPolicy.module.css';

const PrivacyPolicy = ({ onNavigate }) => {
  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <button onClick={() => onNavigate('landing')} className={styles.backButton}>&larr; Ana Sayfaya Dön</button>
        
        <h1>Gizlilik Politikası</h1>
        <p><strong>Son güncellenme: 08 Ağustos 2025</strong></p>
        <p>Bu Gizlilik Politikası, Hizmeti kullandığınızda bilgilerinizin toplanması, kullanılması ve ifşa edilmesine ilişkin politikalarımızı ve prosedürlerimizi açıklamaktadır ve size gizlilik haklarınızı ve yasaların sizi nasıl koruduğunu anlatmaktadır.</p>
        <p>Kişisel verilerinizi Hizmeti sağlamak ve geliştirmek için kullanırız. Hizmeti kullanarak, bilgilerin bu Gizlilik Politikasına uygun olarak toplanmasını ve kullanılmasını kabul etmiş olursunuz.</p>
        
        <h2>Yorumlama ve Tanımlar</h2>
        <h3>Yorumlama</h3>
        <p>Baş harfi büyük olan kelimeler, aşağıdaki koşullar altında tanımlanan anlamlara sahiptir. Aşağıdaki tanımlar, tekil veya çoğul olarak görünmelerine bakılmaksızın aynı anlama gelecektir.</p>
        <h3>Tanımlar</h3>
        <p>Bu Gizlilik Politikasının amaçları doğrultusunda:</p>
        <ul>
            <li><p><strong>Hesap</strong>, Hizmetimize veya Hizmetimizin bölümlerine erişmeniz için oluşturulan benzersiz bir hesap anlamına gelir.</p></li>
            <li><p><strong>Uygulama</strong>, Şirket tarafından sağlanan yazılım programı olan Tua Pilates'i ifade eder.</p></li>
            <li><p><strong>Şirket</strong> (bu Sözleşmede "Şirket", "Biz", "Bize" veya "Bizim" olarak anılır) Tua Pilates'i ifade eder.</p></li>
            <li><p><strong>Ülke</strong>, Türkiye'yi ifade eder.</p></li>
            <li><p><strong>Cihaz</strong>, bilgisayar, cep telefonu veya dijital tablet gibi Hizmete erişebilen herhangi bir cihaz anlamına gelir.</p></li>
            <li><p><strong>Kişisel Veri</strong>, kimliği belirli veya belirlenebilir bir bireye ilişkin her türlü bilgidir.</p></li>
            <li><p><strong>Hizmet</strong>, Uygulamayı ifade eder.</p></li>
            <li><p><strong>Siz</strong>, Hizmete erişen veya Hizmeti kullanan birey veya bu bireyin adına Hizmete eriştiği veya kullandığı şirket veya diğer tüzel kişilik anlamına gelir.</p></li>
        </ul>

        <h2>Kişisel Verilerinizin Toplanması ve Kullanılması</h2>
        <h3>Toplanan Veri Türleri</h3>
        <h4>Kişisel Veriler</h4>
        <p>Hizmetimizi kullanırken, Sizinle iletişim kurmak veya Sizi tanımlamak için kullanılabilecek belirli kişisel olarak tanımlanabilir bilgileri Bize sağlamanızı isteyebiliriz. Kişisel olarak tanımlanabilir bilgiler şunları içerebilir, ancak bunlarla sınırlı değildir:</p>
        <ul>
            <li><p>E-posta adresi</p></li>
            <li><p>Ad ve soyad</p></li>
            <li><p>Telefon numarası</p></li>
        </ul>
        
        <h3>Kişisel Verilerinizin Kullanımı</h3>
        <p>Şirket, Kişisel Verileri aşağıdaki amaçlar için kullanabilir:</p>
        <ul>
            <li><p><strong>Hizmetimizi sağlamak ve sürdürmek için</strong>, Hizmetimizin kullanımını izlemek de dahil olmak üzere.</p></li>
            <li><p><strong>Hesabınızı yönetmek için:</strong> Hizmetin bir kullanıcısı olarak kaydınızı yönetmek. Sağladığınız Kişisel Veriler, kayıtlı bir kullanıcı olarak size sunulan Hizmetin farklı işlevlerine erişmenizi sağlayabilir.</p></li>
            <li><p><strong>Sizinle iletişim kurmak için:</strong> E-posta, telefon aramaları, SMS veya bir mobil uygulamanın anlık bildirimleri gibi diğer eşdeğer elektronik iletişim biçimleriyle, güncellemeler veya işlevler, ürünler veya sözleşmeli hizmetlerle ilgili bilgilendirici iletişimler hakkında, bunların uygulanması için gerekli veya makul olduğunda, güvenlik güncellemeleri de dahil olmak üzere Sizinle iletişim kurmak.</p></li>
            <li><p><strong>Taleplerinizi yönetmek için:</strong> Bize olan taleplerinize katılmak ve bunları yönetmek.</p></li>
        </ul>

        <h2>Kişisel Verilerinizin Saklanması</h2>
        <p>Şirket, Kişisel Verilerinizi yalnızca bu Gizlilik Politikasında belirtilen amaçlar için gerekli olduğu sürece saklayacaktır. Kişisel Verilerinizi yasal yükümlülüklerimize uymak (örneğin, verilerinizi yürürlükteki yasalara uymak için saklamamız gerekiyorsa), anlaşmazlıkları çözmek ve yasal anlaşmalarımızı ve politikalarımızı uygulamak için gerekli olduğu ölçüde saklayacak ve kullanacağız.</p>
        
        <h2>Kişisel Verilerinizi Silme</h2>
        <p>Hakkınızda topladığımız Kişisel Verileri silme veya silmemize yardımcı olmamızı talep etme hakkına sahipsiniz. Hesabınız varsa, giriş yaparak ve kişisel bilgilerinizi yönetmenize olanak tanıyan hesap ayarları bölümünü ziyaret ederek bilgilerinizi istediğiniz zaman güncelleyebilir, değiştirebilir veya silebilirsiniz. Bize sağladığınız herhangi bir kişisel bilgiye erişim, düzeltme veya silme talebinde bulunmak için Bizimle de iletişime geçebilirsiniz.</p>
        
        <h2>Bu Gizlilik Politikasındaki Değişiklikler</h2>
        <p>Gizlilik Politikamızı zaman zaman güncelleyebiliriz. Herhangi bir değişikliği bu sayfada yeni Gizlilik Politikasını yayınlayarak Size bildireceğiz. Değişiklikler bu sayfada yayınlandığında yürürlüğe girer.</p>
        
        <h2>Bize Ulaşın</h2>
        <p>Bu Gizlilik Politikası hakkında herhangi bir sorunuz varsa, bizimle iletişime geçebilirsiniz:</p>
        <ul>
            <li>E-posta ile: tuapilatesstudio@gmail.com</li>
        </ul>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
