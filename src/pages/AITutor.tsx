import Atmosphere from "@/components/layout/Atmosphere";
import Header from "@/components/layout/Header";
import AITutorChat from "@/components/ai/AITutorChat";
import SEOHead from "@/components/SEOHead";

const AITutor = () => {
  return (
    <>
      <SEOHead
        title="AI ტუტორი"
        description="დაუსვი ნებისმიერი კითხვა პროგრამირებაზე AI ტუტორს და მიიღე დეტალური პასუხი ქართულ ენაზე."
        path="/ai-tutor"
      />
      <Atmosphere />
      <Header />
      <div className="cz-ai-page"><AITutorChat /></div>
    </>
  );
};

export default AITutor;
